<?php

namespace App\Policies;

use App\Models\Periode;
use App\Models\User;

class PeriodePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('manage_period');
    }

    public function view(User $user, Periode $periode): bool
    {
        return $user->hasPermission('manage_period');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('manage_period');
    }

    public function update(User $user, Periode $periode): bool
    {
        return $user->hasPermission('manage_period');
    }

    public function delete(User $user, Periode $periode): bool
    {
        return $user->hasPermission('manage_period');
    }
}