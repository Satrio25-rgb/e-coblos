<?php

namespace App\Providers;

use App\Models\Candidate;
use App\Models\Permission;
use App\Models\Periode;
use App\Models\Role;
use App\Models\User;
use App\Observers\CandidateObserver;
use App\Observers\PermissionObserver;
use App\Observers\PeriodeObserver;
use App\Observers\RoleObserver;
use App\Observers\UserObserver;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        Candidate::observe(CandidateObserver::class);
        Periode::observe(PeriodeObserver::class);
        User::observe(UserObserver::class);
        Role::observe(RoleObserver::class);
        Permission::observe(PermissionObserver::class);
    }
}
