<?php

namespace App\Policies;

use App\Models\Candidate;
use App\Models\User;

class CandidatePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('manage_candidate');
    }

    public function view(User $user, Candidate $candidate): bool
    {
        return $user->hasPermission('manage_candidate');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('manage_candidate');
    }

    public function update(User $user, Candidate $candidate): bool
    {
        return $user->hasPermission('manage_candidate');
    }

    public function delete(User $user, Candidate $candidate): bool
    {
        return $user->hasPermission('manage_candidate');
    }
}