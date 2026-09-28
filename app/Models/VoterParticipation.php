<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VoterParticipation extends Model
{
    use HasFactory;

    protected $fillable = ['voter_id', 'periode_id', 'kategori_id', 'waktu_memilih'];

    public function voter()
    {
        return $this->belongsTo(Voter::class);
    }

    public function periode()
    {
        return $this->belongsTo(Periode::class);
    }

    public function kategori()
    {
        return $this->belongsTo(Kategori::class);
    }
}
