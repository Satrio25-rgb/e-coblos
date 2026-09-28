<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PermissionMiddleware
{
    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        abort_unless(
            $request->user() && collect($permissions)->every(
                fn (string $permission): bool => $request->user()->hasPermission($permission)
            ),
            403
        );

        return $next($request);
    }
}