<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Fakultas extends Model
{
    use HasFactory;

    protected $fillable = ['nama_fakultas'];

    public const ALIASES = [
        'fikom' => 'Fakultas Ilmu Komputer',
        'fasilkom' => 'Fakultas Ilmu Komputer',
        'ilmu komputer' => 'Fakultas Ilmu Komputer',
        'ft' => 'Fakultas Teknik',
        'teknik' => 'Fakultas Teknik',
        'fe' => 'Fakultas Ekonomi',
        'feb' => 'Fakultas Ekonomi',
        'ekonomi' => 'Fakultas Ekonomi',
        'ekonomi dan bisnis' => 'Fakultas Ekonomi',
        'fkip' => 'Fakultas Keguruan dan Ilmu Pendidikan',
        'keguruan dan ilmu pendidikan' => 'Fakultas Keguruan dan Ilmu Pendidikan',
        'keguruan' => 'Fakultas Keguruan dan Ilmu Pendidikan',
        'ilmu pendidikan' => 'Fakultas Keguruan dan Ilmu Pendidikan',
        'fai' => 'Fakultas Agama Islam',
        'agama islam' => 'Fakultas Agama Islam',
    ];

    public function prodis()
    {
        return $this->hasMany(Prodi::class);
    }

    public static function cleanName(string $value): string
    {
        $cleaned = trim($value);
        $cleaned = preg_replace('/\s+/u', ' ', $cleaned) ?? $cleaned;
        $cleaned = preg_replace('/^(?:fakultas|fak\.?)\s+/iu', '', $cleaned) ?? $cleaned;

        return trim($cleaned);
    }

    public static function resolveByName(?string $value): ?self
    {
        $raw = trim((string) $value);
        if ($raw === '') {
            return null;
        }

        if (ctype_digit($raw)) {
            return self::query()->find((int) $raw);
        }

        $rawLower = mb_strtolower((string) preg_replace('/\s+/u', ' ', $raw), 'UTF-8');
        $cleaned = self::cleanName($raw);
        $cleanedLower = mb_strtolower($cleaned, 'UTF-8');

        $candidates = array_values(array_unique(array_filter([
            $rawLower,
            $cleanedLower,
            'fakultas '.$cleanedLower,
            isset(self::ALIASES[$rawLower]) ? mb_strtolower(self::ALIASES[$rawLower], 'UTF-8') : null,
            isset(self::ALIASES[$cleanedLower]) ? mb_strtolower(self::ALIASES[$cleanedLower], 'UTF-8') : null,
        ])));

        foreach ($candidates as $candidate) {
            $match = self::query()
                ->whereRaw('LOWER(TRIM(nama_fakultas)) = ?', [$candidate])
                ->first();

            if ($match) {
                return $match;
            }
        }

        if ($cleanedLower !== '') {
            return self::query()
                ->whereRaw('LOWER(TRIM(nama_fakultas)) LIKE ?', ['%'.$cleanedLower.'%'])
                ->first();
        }

        return null;
    }
}