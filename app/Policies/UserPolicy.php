<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('manage_user');
    }

    public function view(User $user, User $subject): bool
    {
        return $user->hasPermission('manage_user');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('manage_user');
    }

    public function update(User $user, User $subject): bool
    {
        return $user->hasPermission('manage_user');
    }

    public function delete(User $user, User $subject): bool
    {
        return $user->hasPermission('manage_user');
    }
}