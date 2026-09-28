<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VoterPeriod extends Model
{
    protected $fillable = ['voter_id', 'periode_id', 'status'];

    public function voter(): BelongsTo
    {
        return $this->belongsTo(Voter::class);
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(Periode::class);
    }
}
