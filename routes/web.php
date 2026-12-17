<?php

use App\Http\Controllers\DesignSystemController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('welcome');
})->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard');
    })->name('dashboard');

    Route::get('design-system', [DesignSystemController::class, 'show'])->name('design-system');
    Route::post('design-system/demo', [DesignSystemController::class, 'submitDemo'])->name('design-system.demo');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
