<?php

namespace App\Observers;

use App\Models\User;
use App\Services\AuditLogger;

class UserObserver
{
    public function created(User $user): void
    {
        AuditLogger::log('CREATE_USER', 'User', null, $user->getAttributes());
    }

    public function updated(User $user): void
    {
        $action = $user->wasChanged(['role', 'role_id'])
            ? 'CHANGE_USER_ROLE'
            : ($user->wasChanged('password') ? 'RESET_USER_PASSWORD' : 'UPDATE_USER');

        AuditLogger::log(
            $action,
            'User',
            array_intersect_key($user->getOriginal(), $user->getChanges()),
            $user->getChanges()
        );
    }

    public function deleted(User $user): void
    {
        AuditLogger::log('DELETE_USER', 'User', $user->getOriginal(), null);
    }
}