<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Traits\Auditable;

class Candidate extends Model
{
    use Auditable, HasFactory;

    protected $fillable = [
        'kategori_id', 'periode_id', 'fakultas_id', 'prodi_id', 
        'nomor_urut', 'nama_paslon', 'foto', 'visi', 'misi'
    ];

    public function kategori()
    {
        return $this->belongsTo(Kategori::class);
    }

    public function periode()
    {
        return $this->belongsTo(Periode::class);
    }

    public function fakultas()
    {
        return $this->belongsTo(Fakultas::class);
    }

    public function prodi()
    {
        return $this->belongsTo(Prodi::class);
    }

    public function votes()
    {
        return $this->hasMany(\App\Models\Vote::class);
    }
}
