<?php

use App\Http\Controllers\ClientController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeliverableController;
use App\Http\Controllers\DemoController;
use App\Http\Controllers\DesignSystemController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\StripeWebhookController;
use App\Http\Controllers\SwitchWorkspaceController;
use App\Http\Controllers\TeamController;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Support\Facades\Route;

// Signed-in people go straight to their dashboard; everyone else sees what ClientNest is.
Route::get('/', LandingController::class)->name('home');
Route::post('demo/{as}', DemoController::class)->middleware(['guest', 'throttle:20,1'])->name('demo');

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
        Route::resource('invoices', InvoiceController::class);
        Route::post('invoices/{invoice}/send', [InvoiceController::class, 'send'])->name('invoices.send');
        Route::post('invoices/{invoice}/mark-paid', [InvoiceController::class, 'markPaid'])->name('invoices.mark-paid');
        Route::post('invoices/{invoice}/void', [InvoiceController::class, 'void'])->name('invoices.void');
        Route::post('invoices/{invoice}/checkout', [InvoiceController::class, 'checkout'])->name('invoices.checkout');
        Route::get('invoices/{invoice}/payment', [InvoiceController::class, 'paymentReturn'])->name('invoices.payment-return');
        Route::post('projects/{project}/deliverables/{deliverable}/comments', [CommentController::class, 'store'])->name('projects.deliverables.comments.store');
        Route::patch('projects/{project}/deliverables/{deliverable}/comments/{comment}/resolve', [CommentController::class, 'resolve'])->name('projects.deliverables.comments.resolve');
        Route::delete('projects/{project}/deliverables/{deliverable}/comments/{comment}', [CommentController::class, 'destroy'])->name('projects.deliverables.comments.destroy');
    });
    Route::get('files/{version}', [DeliverableController::class, 'file'])->name('deliverable-versions.file');

    Route::get('clients', [ClientController::class, 'index'])->name('clients.index');
    Route::post('clients', [ClientController::class, 'store'])->name('clients.store');

    Route::get('team', [TeamController::class, 'index'])->name('team.index');
    Route::post('team/invitations', [TeamController::class, 'invite'])->name('team.invitations.store');
    Route::post('team/invitations/{invitation}/resend', [TeamController::class, 'resend'])->name('team.invitations.resend');
    Route::delete('team/invitations/{invitation}', [TeamController::class, 'revoke'])->name('team.invitations.destroy');
    Route::post('invitations/{token}/accept', [InvitationController::class, 'accept'])->middleware('throttle:10,1')->name('invitations.accept');

    Route::post('workspaces/{workspace}/switch', SwitchWorkspaceController::class)->name('workspaces.switch');

    Route::get('design-system', [DesignSystemController::class, 'show'])->name('design-system');
    Route::post('design-system/demo', [DesignSystemController::class, 'submitDemo'])->name('design-system.demo');
});

// The link in an invitation email works whether or not you're signed in.
Route::get('invitations/{token}', [InvitationController::class, 'show'])->name('invitations.show');
Route::post('invitations/{token}/register', [InvitationController::class, 'register'])
    ->middleware(['guest', 'throttle:10,1'])->name('invitations.register');

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';

// Stripe calls this directly: no session or CSRF token, verified by its signature instead.
Route::post('stripe/webhook', StripeWebhookController::class)
    ->withoutMiddleware([ValidateCsrfToken::class])
    ->name('stripe.webhook');
