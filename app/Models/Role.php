<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use App\Traits\Auditable;
use App\Services\AuditLogger;

class Role extends Model
{
    use Auditable;
    protected $fillable = ['name', 'description'];

    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions');
    }

    public function grantPermission(Permission $permission): void
    {
        if ($this->permissions()->whereKey($permission->getKey())->exists()) {
            return;
        }

        $this->permissions()->attach($permission->getKey());
        AuditLogger::log('GRANT_PERMISSION', 'RolePermission', null, [
            'role_id' => $this->getKey(),
            'permission' => $permission->name,
        ]);
    }

    public function revokePermission(Permission $permission): void
    {
        if (! $this->permissions()->whereKey($permission->getKey())->exists()) {
            return;
        }

        $this->permissions()->detach($permission->getKey());
        AuditLogger::log('REVOKE_PERMISSION', 'RolePermission', [
            'role_id' => $this->getKey(),
            'permission' => $permission->name,
        ], null);
    }
}