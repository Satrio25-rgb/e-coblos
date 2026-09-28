<?php

namespace App\Observers;

use App\Models\Periode;
use App\Services\AuditLogger;

class PeriodeObserver
{
    public function created(Periode $periode): void
    {
        AuditLogger::log('CREATE_PERIODE', 'Periode', null, $periode->getAttributes());
    }

    public function updated(Periode $periode): void
    {
        $action = $periode->wasChanged('status')
            ? 'CHANGE_PERIODE_STATUS'
            : 'UPDATE_PERIODE';

        AuditLogger::log(
            $action,
            'Periode',
            array_intersect_key($periode->getOriginal(), $periode->getChanges()),
            $periode->getChanges()
        );
    }

    public function deleted(Periode $periode): void
    {
        AuditLogger::log('DELETE_PERIODE', 'Periode', $periode->getOriginal(), null);
    }
}