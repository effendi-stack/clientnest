<?php

use App\Enums\InvoiceStatus;
use App\Models\Activity;
use App\Models\Client;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    Notification::fake();
    config(['services.stripe.webhook_secret' => 'whsec_test_secret']);

    $admin = User::factory()->create();
    $workspace = Workspace::factory()->create(['owner_id' => $admin->id]);
    $project = Project::factory()->create(['client_id' => Client::factory()->create(['workspace_id' => $workspace->id])->id]);

    $this->invoice = Invoice::withoutGlobalScopes()->forceCreate([
        'workspace_id' => $workspace->id, 'project_id' => $project->id, 'sequence' => 1,
        'status' => InvoiceStatus::Sent, 'issue_date' => today(), 'due_date' => today()->addDays(14),
        'subtotal_cents' => 100000, 'tax_cents' => 8000, 'total_cents' => 108000,
    ]);
});

/** Posts an event signed the way Stripe signs them. */
function stripeWebhook($test, array $session, string $type = 'checkout.session.completed', ?string $secret = 'whsec_test_secret')
{
    $payload = json_encode(['id' => 'evt_1', 'object' => 'event', 'type' => $type, 'data' => ['object' => ['object' => 'checkout.session', ...$session]]]);
    $timestamp = time();
    $signature = hash_hmac('sha256', "{$timestamp}.{$payload}", $secret);

    return $test->call('POST', '/stripe/webhook', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_STRIPE_SIGNATURE' => "t={$timestamp},v1={$signature}",
    ], $payload);
}

function paidSession(Invoice $invoice, array $overrides = []): array
{
    return [
        'id' => 'cs_test_1', 'payment_status' => 'paid', 'amount_total' => $invoice->total_cents, 'currency' => 'myr',
        'payment_intent' => 'pi_abc', 'metadata' => ['invoice_id' => (string) $invoice->id], ...$overrides,
    ];
}

it('marks the invoice paid from a signed Stripe event, once', function () {
    stripeWebhook($this, paidSession($this->invoice))->assertOk();
    stripeWebhook($this, paidSession($this->invoice))->assertOk(); // Stripe retries: no double booking

    expect($this->invoice->fresh())
        ->status->toBe(InvoiceStatus::Paid)
        ->paid_via->toBe('card')
        ->stripe_payment_intent_id->toBe('pi_abc');
    expect(Activity::withoutGlobalScopes()->where('action', 'invoice.paid')->count())->toBe(1);
});

it('rejects events without a valid signature', function () {
    stripeWebhook($this, paidSession($this->invoice), secret: 'whsec_wrong')->assertStatus(400);

    expect($this->invoice->fresh()->status)->toBe(InvoiceStatus::Sent);
});

it('ignores payments that don’t match the invoice', function (array $overrides) {
    stripeWebhook($this, paidSession($this->invoice, $overrides))->assertOk();

    expect($this->invoice->fresh()->status)->toBe(InvoiceStatus::Sent);
})->with([
    'wrong amount' => [['amount_total' => 100]],
    'wrong currency' => [['currency' => 'usd']],
    'not paid' => [['payment_status' => 'unpaid']],
    'unknown invoice' => [['metadata' => ['invoice_id' => '999999']]],
]);

it('ignores other event types', function () {
    stripeWebhook($this, paidSession($this->invoice), 'checkout.session.expired')->assertOk();

    expect($this->invoice->fresh()->status)->toBe(InvoiceStatus::Sent);
});

it('is switched off until a webhook secret is set', function () {
    config(['services.stripe.webhook_secret' => null]);

    stripeWebhook($this, paidSession($this->invoice))->assertNotFound();
});
