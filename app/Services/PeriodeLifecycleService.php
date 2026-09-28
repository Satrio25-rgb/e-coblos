<?php

namespace App\Services;

use App\Models\Periode;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PeriodeLifecycleService
{
    private const NEXT_STATUS = [
        'DRAFT' => 'OPEN',
        'OPEN' => 'CLOSE',
        'CLOSE' => 'FINALIZE',
        'FINALIZE' => 'PUBLISHED',
    ];

    public function transition(Periode $periode, string $targetStatus, User $actor): Periode
    {
        return DB::transaction(function () use ($periode, $targetStatus, $actor): Periode {
            $periods = Periode::query()->orderBy('id')->lockForUpdate()->get();
            $lockedPeriode = $periods->firstWhere('id', $periode->getKey());

            if (! $lockedPeriode || (self::NEXT_STATUS[$lockedPeriode->status] ?? null) !== $targetStatus) {
                throw ValidationException::withMessages([
                    'status' => 'Status periode hanya dapat maju satu tahap: DRAFT, OPEN, CLOSE, FINALIZE, PUBLISHED.',
                ]);
            }

            if ($targetStatus === 'OPEN') {
                if ($periods->contains(fn (Periode $item): bool => $item->id !== $lockedPeriode->id && $item->status === 'OPEN')) {
                    throw ValidationException::withMessages([
                        'status' => 'Periode lain masih berstatus OPEN. Tutup periode tersebut sebelum membuka periode baru.',
                    ]);
                }

                if (! $lockedPeriode->candidates()->exists()) {
                    throw ValidationException::withMessages([
                        'status' => 'Periode harus memiliki kandidat sebelum dapat dibuka.',
                    ]);
                }

                if (! $lockedPeriode->panitia()->whereHas('role', fn ($query) => $query->where('name', 'admin_kpu'))->exists()) {
                    throw ValidationException::withMessages([
                        'status' => 'Tugaskan minimal satu Admin KPU ke periode sebelum membukanya.',
                    ]);
                }
            }

            $lockedPeriode->status = $targetStatus;
            $lockedPeriode->save();

            DB::table('period_locks')->updateOrInsert(
                ['periode_id' => $lockedPeriode->id],
                [
                    'lock_candidate' => in_array($targetStatus, ['OPEN', 'CLOSE', 'FINALIZE', 'PUBLISHED'], true),
                    'lock_voting' => in_array($targetStatus, ['CLOSE', 'FINALIZE', 'PUBLISHED'], true),
                    'lock_result' => in_array($targetStatus, ['FINALIZE', 'PUBLISHED'], true),
                    'locked_by' => $actor->id,
                    'locked_at' => now(),
                ]
            );

            return $lockedPeriode;
        });
    }
}