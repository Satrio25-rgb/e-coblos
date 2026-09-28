<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable; // Ubah ini
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Voter extends Authenticatable // Gunakan Authenticatable, bukan Model
{
    use HasFactory, Notifiable;

    protected $fillable = [
        'nim',
        'password',
        'nama',
        'email',
        'prodi_id',
        'is_active',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    // Relasi ke Prodi
    public function prodi(): BelongsTo
    {
        return $this->belongsTo(Prodi::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function adminAccount(): BelongsTo
    {
        return $this->user();
    }

    public function voterPeriods(): HasMany
    {
        return $this->hasMany(VoterPeriod::class);
    }

    public function canVote(Periode $periode): bool
    {
        return $this->is_active && $this->voterPeriods()
            ->where('periode_id', $periode->id)->where('status', 'ACTIVE')->exists();
    }
}
