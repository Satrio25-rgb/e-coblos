<?php

namespace App\Observers;

use App\Models\Role;
use App\Services\AuditLogger;

class RoleObserver
{
    public function created(Role $role): void
    {
        AuditLogger::log('CREATE_ROLE', 'Role', null, $role->getAttributes());
    }

    public function updated(Role $role): void
    {
        AuditLogger::log(
            'UPDATE_ROLE',
            'Role',
            array_intersect_key($role->getOriginal(), $role->getChanges()),
            $role->getChanges()
        );
    }

    public function deleted(Role $role): void
    {
        AuditLogger::log('DELETE_ROLE', 'Role', $role->getOriginal(), null);
    }
}