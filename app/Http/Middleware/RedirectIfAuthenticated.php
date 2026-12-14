<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class RedirectIfAuthenticated
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$guards): Response
    {
        if (empty($guards)) {
            $guards = [$request->is('admin') || $request->is('admin/*') ? 'web' : 'voter'];
        }

        foreach ($guards as $guard) {
            $resolvedGuard = $guard ?? ($request->is('admin') || $request->is('admin/*') ? 'web' : 'voter');

            if (! Auth::guard($resolvedGuard)->check()) {
                continue;
            }

            if ($resolvedGuard === 'voter') {
                return redirect()->route('dashboard');
            }

            /** @var \App\Models\User|null $user */
            $user = Auth::guard($resolvedGuard)->user();
            $role = $user?->effectiveRoleName();

            if (! $user || ! in_array($role, ['super_admin', 'admin_kpu', 'bawaslu', 'saksi'], true) || ! $user->hasPermission('view_monitoring')) {
                Auth::guard($resolvedGuard)->logout();
                continue;
            }

            return redirect()->route('admin.dashboard');
        }

        return $next($request);
    }
}
