<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Prodi extends Model
{
    use HasFactory;

    protected $fillable = ['fakultas_id', 'nama_prodi'];

    public const ALIASES = [
        'dkv' => 'desain komunikasi visual',
        'desain komunikasi visual' => 'dkv',
        'pgsd' => 'pendidikan guru sekolah dasar',
        'pendidikan guru sekolah dasar' => 'pgsd',
        'pbi' => 'pendidikan bahasa inggris',
        'pendidikan bahasa inggris' => 'pbi',
        'pgmi' => 'pendidikan guru madrasah ibtidaiyah',
        'pendidikan guru madrasah ibtidaiyah' => 'pgmi',
        'piaud' => 'pendidikan islam anak usia dini',
        'pendidikan islam anak usia dini' => 'piaud',
        'ti' => 'teknik informatika',
        'si' => 'sistem informasi',
    ];

    public function fakultas()
    {
        return $this->belongsTo(Fakultas::class);
    }

    public function voters()
    {
        return $this->hasMany(Voter::class);
    }

    public static function cleanName(string $value): string
    {
        $cleaned = trim($value);
        $cleaned = preg_replace('/\s+/u', ' ', $cleaned) ?? $cleaned;
        $cleaned = preg_replace(
            '/^(?:(?:program\s+studi|prodi|jurusan)\s+|(?:s\.?\s*1|s-1|s\.?\s*2|s-2|d\.?\s*1|d-1|d\.?\s*2|d-2|d\.?\s*3|d-3|d\.?\s*4|d-4|sarjana|diploma)\s+)+/iu',
            '',
            $cleaned
        ) ?? $cleaned;
        $cleaned = preg_replace(
            '/\s*(?:\((?:s\.?\s*1|s-1|d\.?\s*3|d-3|d\.?\s*4|d-4)\)|-\s*(?:s\.?\s*1|s-1|d\.?\s*3|d-3|d\.?\s*4|d-4))$/iu',
            '',
            $cleaned
        ) ?? $cleaned;

        return trim($cleaned);
    }

    public static function resolveByName(string $prodiValue, ?string $fakultasValue = null): ?self
    {
        $raw = trim($prodiValue);
        if ($raw === '') {
            return null;
        }

        if (ctype_digit($raw)) {
            return self::query()->find((int) $raw);
        }

        $cleaned = self::cleanName($raw);
        if ($cleaned === '') {
            return null;
        }

        $cleanedLower = mb_strtolower($cleaned, 'UTF-8');
        $rawLower = mb_strtolower((string) preg_replace('/\s+/u', ' ', $raw), 'UTF-8');

        $candidates = array_values(array_unique(array_filter([
            $cleanedLower,
            self::ALIASES[$cleanedLower] ?? null,
            $rawLower,
        ])));

        $fakultas = Fakultas::resolveByName($fakultasValue);

        $search = function (?int $fakultasId) use ($candidates): ?self {
            foreach ($candidates as $candidate) {
                $exact = self::query()
                    ->when($fakultasId !== null, fn ($q) => $q->where('fakultas_id', $fakultasId))
                    ->whereRaw('LOWER(TRIM(nama_prodi)) = ?', [$candidate])
                    ->first();

                if ($exact) {
                    return $exact;
                }
            }

            foreach ($candidates as $candidate) {
                if (mb_strlen($candidate, 'UTF-8') < 3) {
                    continue;
                }

                $like = self::query()
                    ->when($fakultasId !== null, fn ($q) => $q->where('fakultas_id', $fakultasId))
                    ->whereRaw('LOWER(TRIM(nama_prodi)) LIKE ?', ['%'.$candidate.'%'])
                    ->first();

                if ($like) {
                    return $like;
                }
            }

            return null;
        };

        if ($fakultas !== null) {
            $scoped = $search($fakultas->id);
            if ($scoped !== null) {
                return $scoped;
            }
        }

        return $search(null);
    }
}
