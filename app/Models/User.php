<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use App\Traits\Auditable;

class User extends Authenticatable
{
    use Auditable, HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'voter_id',
        'name',
        'email',
        'password',
        'role',
        'role_id',
        'email_verified_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
    ];

    public const DEFAULT_ROLE_PERMISSIONS = [
        'super_admin' => [
            'manage_user',
            'manage_candidate',
            'manage_period',
            'manage_voter',
            'reset_password',
            'view_monitoring',
            'view_audit_log',
            'export_result',
            'approve_request',
            'export_audit_report',
        ],
        'admin_kpu' => [
            'manage_candidate',
            'view_monitoring',
            'export_result',
        ],
        'saksi' => [
            'view_monitoring',
            'export_result',
        ],
        'bawaslu' => [
            'view_monitoring',
            'view_audit_log',
            'approve_request',
            'export_audit_report',
        ],
        'voter' => [],
    ];

    public function voter(): HasOne
    {
        return $this->hasOne(Voter::class);
    }

    public function canVote(Periode $periode): bool
    {
        return $this->voter()->where('is_active', true)->whereHas('voterPeriods', function ($query) use ($periode) {
            $query->where('periode_id', $periode->id)->where('status', 'ACTIVE');
        })->exists();
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function assignedPeriodes(): BelongsToMany
    {
        return $this->belongsToMany(Periode::class, 'periode_panitia')->withTimestamps();
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class);
    }

    public function hasPermission(string $permission): bool
    {
        $roleName = $this->effectiveRoleName();

        if ($roleName === 'super_admin') {
            return true;
        }

        if ($this->role_id !== null) {
            $hasRolePermission = $this->role()
                ->whereHas('permissions', fn ($query) => $query->where('name', $permission))
                ->exists();

            if ($hasRolePermission) {
                return true;
            }

            // If the role has explicit permissions configured in DB, respect that configuration
            if ($this->role()->whereHas('permissions')->exists()) {
                return false;
            }
        }

        if ($roleName !== null) {
            $roleQuery = Role::query()->where('name', $roleName);

            if ((clone $roleQuery)->whereHas('permissions', fn ($query) => $query->where('name', $permission))->exists()) {
                return true;
            }

            if ((clone $roleQuery)->whereHas('permissions')->exists()) {
                return false;
            }

            return in_array($permission, self::DEFAULT_ROLE_PERMISSIONS[$roleName] ?? [], true);
        }

        return false;
    }

    public function permissionNames(): array
    {
        $roleName = $this->effectiveRoleName();

        if ($roleName === 'super_admin') {
            return self::DEFAULT_ROLE_PERMISSIONS['super_admin'];
        }

        $names = [];

        if ($this->role_id !== null) {
            $names = Permission::query()
                ->whereHas('roles', fn ($query) => $query->whereKey($this->role_id))
                ->pluck('name')
                ->all();
        }

        if (empty($names) && $roleName !== null) {
            $roleId = Role::query()->where('name', $roleName)->value('id');
            if ($roleId) {
                $names = Permission::query()
                    ->whereHas('roles', fn ($query) => $query->whereKey($roleId))
                    ->pluck('name')
                    ->all();
            }

            if (empty($names)) {
                $names = self::DEFAULT_ROLE_PERMISSIONS[$roleName] ?? [];
            }
        }

        if ($roleName === 'admin_kpu') {
            $names = array_values(array_diff($names, ['manage_period']));

            if ($this->assignedPeriodes()->exists() && ! in_array('manage_voter', $names, true)) {
                $names[] = 'manage_voter';
            }
        }

        return $names;
    }

    public function effectiveRoleName(): ?string
    {
        $raw = null;

        if ($this->relationLoaded('role')) {
            $related = $this->getRelation('role');
            if ($related instanceof Role) {
                $raw = $related->name;
            }
        }

        if ($raw === null && $this->role_id !== null) {
            $raw = $this->role()->value('name');
        }

        $raw ??= $this->attributes['role'] ?? null;

        if (! is_string($raw) || trim($raw) === '') {
            return null;
        }

        return strtolower(str_replace([' ', '-'], '_', trim($raw)));
    }
}
