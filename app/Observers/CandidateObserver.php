<?php

namespace App\Observers;

use App\Models\Candidate;
use App\Services\AuditLogger;

class CandidateObserver
{
    public function created(Candidate $candidate): void
    {
        AuditLogger::log('CREATE_CANDIDATE', 'Candidate', null, $candidate->getAttributes());
    }

    public function updated(Candidate $candidate): void
    {
        AuditLogger::log(
            'UPDATE_CANDIDATE',
            'Candidate',
            array_intersect_key($candidate->getOriginal(), $candidate->getChanges()),
            $candidate->getChanges()
        );
    }

    public function deleted(Candidate $candidate): void
    {
        AuditLogger::log('DELETE_CANDIDATE', 'Candidate', $candidate->getOriginal(), null);
    }
}