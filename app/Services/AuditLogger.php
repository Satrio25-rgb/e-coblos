<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Auth;

class AuditLogger
{
    private const SENSITIVE_KEYS = [
        'password',
        'password_confirmation',
        'remember_token',
        'api_token',
        'token',
        'voter_id',
        'nim',
        'selections',
        'candidate_id',
    ];

    public static function log(
        string $action,
        string $module,
        ?array $oldValues = null,
        ?array $newValues = null,
    ): AuditLog {
        $user = Auth::guard('web')->user();

        return AuditLog::create([
            'user_id' => $user instanceof User ? $user->getKey() : null,
            'action' => strtoupper($action),
            'module' => $module,
            'old_values' => self::sanitize($oldValues),
            'new_values' => self::sanitize($newValues),
            'ip_address' => app()->runningInConsole() ? null : request()->ip(),
            'user_agent' => app()->runningInConsole() ? null : request()->userAgent(),
        ]);
    }

    public static function sanitize(?array $values): ?array
    {
        if ($values === null) {
            return null;
        }

        foreach (self::SENSITIVE_KEYS as $key) {
            unset($values[$key]);
        }

        foreach ($values as $key => $value) {
            if (is_array($value)) {
                $values[$key] = self::sanitize($value);
            }
        }

        return $values;
    }
}