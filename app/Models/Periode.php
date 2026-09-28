<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use App\Traits\Auditable;

class Periode extends Model
{
    use Auditable, HasFactory;

    protected $fillable = ['nama', 'status', 'start_date', 'end_date'];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    public function candidates()
    {
        return $this->hasMany(Candidate::class);
    }

    public function votes()
    {
        return $this->hasMany(Vote::class);
    }

    public function voterParticipations()
    {
        return $this->hasMany(VoterParticipation::class);
    }

    public function voterPeriods()
    {
        return $this->hasMany(VoterPeriod::class);
    }

    public function panitia(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'periode_panitia')->withTimestamps();
    }
}
