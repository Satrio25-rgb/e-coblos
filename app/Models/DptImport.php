<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DptImport extends Model
{
    protected $fillable = [
        'periode_id', 'user_id', 'file_name', 'success_count', 'failed_count', 'status', 'error_message',
    ];

    public function periode() { return $this->belongsTo(Periode::class); }
    public function user() { return $this->belongsTo(User::class); }
}
