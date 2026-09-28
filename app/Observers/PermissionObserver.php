<?php

namespace App\Observers;

use App\Models\Permission;
use App\Services\AuditLogger;

class PermissionObserver
{
    public function created(Permission $permission): void
    {
        AuditLogger::log('CREATE_PERMISSION', 'Permission', null, $permission->getAttributes());
    }

    public function updated(Permission $permission): void
    {
        AuditLogger::log(
            'UPDATE_PERMISSION',
            'Permission',
            array_intersect_key($permission->getOriginal(), $permission->getChanges()),
            $permission->getChanges()
        );
    }

    public function deleted(Permission $permission): void
    {
        AuditLogger::log('DELETE_PERMISSION', 'Permission', $permission->getOriginal(), null);
    }
}