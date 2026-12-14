<?php

use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\CandidateController;
use App\Http\Controllers\Admin\DptManagementController;
use App\Http\Controllers\Admin\PeriodeManagementController;
use App\Http\Controllers\Admin\ResultManagementController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Public\LandingController;
use App\Http\Controllers\Public\PublishedResultController;
use App\Http\Controllers\VotingController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::get('/', [LandingController::class, 'index'])->name('home');
Route::get('/hasil', [PublishedResultController::class, 'index'])->name('public.results.index');

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware('auth:voter')->name('dashboard');

Route::get('/pemilihan', [VotingController::class, 'index'])
    ->middleware('auth:voter')
    ->name('pemilihan.index');

Route::post('/pemilihan/vote', [VotingController::class, 'store'])
    ->middleware('auth:voter')
    ->name('pemilihan.vote');

Route::middleware('guest:web')
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/login', [AuthController::class, 'create'])->name('login');
        Route::post('/login', [AuthController::class, 'store'])
            ->middleware('throttle:admin-login')
            ->name('login.store');
    });

Route::middleware(['auth:web', 'verified'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])
            ->middleware('permission:view_monitoring')
            ->name('dashboard');
        Route::get('/monitoring', [DashboardController::class, 'monitoring'])
            ->middleware('permission:view_monitoring')
            ->name('monitoring.index');

        Route::get('/saksi/dashboard', [DashboardController::class, 'index'])
            ->middleware('permission:view_monitoring')
            ->name('saksi.dashboard');

        Route::get('/results', [ResultManagementController::class, 'index'])
            ->middleware('permission:view_monitoring')
            ->name('results.index');
        Route::get('/results/export', [ResultManagementController::class, 'export'])
            ->middleware('permission:export_result')
            ->name('results.export');

        Route::post('/logout', [AuthController::class, 'destroy'])
            ->name('logout');

        Route::resource('candidates', CandidateController::class)
            ->except('show')
            ->middleware('permission:manage_candidate');
    });

Route::middleware(['auth:web', 'verified', 'permission:manage_user'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/users', [\App\Http\Controllers\Admin\UserManagementController::class, 'index'])->name('users.index');
        Route::post('/users', [\App\Http\Controllers\Admin\UserManagementController::class, 'store'])->name('users.store');
        Route::patch('/users/{voter}/role', [\App\Http\Controllers\Admin\UserManagementController::class, 'updateRole'])->name('users.role');
        Route::post('/users/{voter}/reset-password', [\App\Http\Controllers\Admin\UserManagementController::class, 'resetPassword'])->name('users.reset-password');
    });

Route::middleware(['auth:web', 'verified', 'permission:view_audit_log'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
    });

Route::middleware(['auth:web', 'verified', 'super_admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/periods', [PeriodeManagementController::class, 'index'])->name('periods.index');
        Route::post('/periods', [PeriodeManagementController::class, 'store'])->name('periods.store');
        Route::put('/periods/{periode}', [PeriodeManagementController::class, 'update'])->name('periods.update');
        Route::put('/periods/{periode}/panitia', [PeriodeManagementController::class, 'assignPanitia'])->name('periods.panitia');
        Route::post('/periods/{periode}/transition', [PeriodeManagementController::class, 'transition'])->name('periods.transition');

        Route::get('/voters', [\App\Http\Controllers\Admin\VoterManagementController::class, 'index'])->name('voters.index');
        Route::post('/voters', [\App\Http\Controllers\Admin\VoterManagementController::class, 'store'])->name('voters.store');
        Route::post('/voters/import', [\App\Http\Controllers\Admin\VoterManagementController::class, 'importCsv'])->name('voters.import');
        Route::post('/voters/{voter}/promote', [\App\Http\Controllers\Admin\VoterManagementController::class, 'promoteToAdmin'])->name('voters.promote');
        Route::delete('/voters/{voter}/demote', [\App\Http\Controllers\Admin\VoterManagementController::class, 'demoteAdmin'])->name('voters.demote');
        Route::post('/voters/{voter}/reset-password', [\App\Http\Controllers\Admin\VoterManagementController::class, 'resetVoterPassword'])->name('voters.reset-password');
    });

Route::middleware(['auth:web', 'verified', 'permission:view_monitoring'])
    ->prefix('admin')->name('admin.')
    ->group(function () {
        Route::get('/dpt', [DptManagementController::class, 'index'])->name('dpt.index');
        Route::post('/dpt/import', [DptManagementController::class, 'import'])->name('dpt.import');
        Route::post('/dpt/preview', [DptManagementController::class, 'preview'])->name('dpt.preview');
        Route::get('/dpt/template', [DptManagementController::class, 'template'])->name('dpt.template');
        Route::patch('/dpt/{voterPeriod}', [DptManagementController::class, 'updateStatus'])->name('dpt.status');
    });

Route::middleware('auth:voter')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
});

require __DIR__.'/auth.php';
