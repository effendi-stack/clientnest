<?php

use App\Http\Controllers\ClientController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeliverableController;
use App\Http\Controllers\DesignSystemController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\SwitchWorkspaceController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::resource('projects', ProjectController::class)->only(['index', 'store', 'show', 'update', 'destroy']);
    Route::patch('projects/{project}/status', [ProjectController::class, 'updateStatus'])->name('projects.status');
    Route::post('projects/{project}/members', [ProjectController::class, 'addMember'])->name('projects.members.store');
    Route::delete('projects/{project}/members/{user}', [ProjectController::class, 'removeMember'])->name('projects.members.destroy');

    Route::scopeBindings()->group(function () {
        Route::post('projects/{project}/deliverables', [DeliverableController::class, 'store'])->name('projects.deliverables.store');
        Route::get('projects/{project}/deliverables/{deliverable}', [DeliverableController::class, 'show'])->name('projects.deliverables.show');
        Route::post('projects/{project}/deliverables/{deliverable}/versions', [DeliverableController::class, 'storeVersion'])->name('projects.deliverables.versions.store');
        Route::post('projects/{project}/deliverables/{deliverable}/decision', [DeliverableController::class, 'decide'])->name('projects.deliverables.decide');
    });
    Route::get('files/{version}', [DeliverableController::class, 'file'])->name('deliverable-versions.file');

    Route::get('clients', [ClientController::class, 'index'])->name('clients.index');
    Route::post('clients', [ClientController::class, 'store'])->name('clients.store');

    Route::post('workspaces/{workspace}/switch', SwitchWorkspaceController::class)->name('workspaces.switch');

    Route::get('design-system', [DesignSystemController::class, 'show'])->name('design-system');
    Route::post('design-system/demo', [DesignSystemController::class, 'submitDemo'])->name('design-system.demo');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
