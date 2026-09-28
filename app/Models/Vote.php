<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Vote extends Model
{
    use HasFactory;

    protected $fillable = ['candidate_id', 'periode_id', 'kategori_id'];

    public function candidate()
    {
        return $this->belongsTo(Candidate::class);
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