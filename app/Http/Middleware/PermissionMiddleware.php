<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PermissionMiddleware
{
    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user('web') ?? $request->user();

        abort_unless(
            $user instanceof \App\Models\User && collect($permissions)->every(
                fn (string $permission): bool => $user->hasPermission($permission)
            ),
            403
        );

        return $next($request);
    }
}