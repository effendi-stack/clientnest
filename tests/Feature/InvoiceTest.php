<?php

use App\Enums\InvoiceStatus;
use App\Enums\WorkspaceRole;
use App\Models\Activity;
use App\Models\Client;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\InvoicePaid;
use App\Notifications\InvoiceSent;
use App\Payments\CheckoutResult;
use App\Payments\CheckoutSession;
use App\Payments\PaymentGateway;
use Illuminate\Support\Facades\Notification;

/** Stands in for Stripe: records what was asked and answers from a script. */
class FakeGateway implements PaymentGateway
{
    public bool $on = true;

    /** @var array<int, Invoice> */
    public array $checkouts = [];

    /** @var array<string, CheckoutResult> */
    public array $results = [];

    public function enabled(): bool
    {
        return $this->on;
    }

    public function createCheckout(Invoice $invoice, string $successUrl, string $cancelUrl): CheckoutSession
    {
        $this->checkouts[] = $invoice;

        return new CheckoutSession('cs_test_'.$invoice->id, 'https://checkout.stripe.test/pay/cs_test_'.$invoice->id);
    }

    public function findCheckout(string $id): ?CheckoutResult
    {
        return $this->results[$id] ?? null;
    }
}

beforeEach(function () {
    Notification::fake();
    $this->gateway = new FakeGateway;
    $this->app->instance(PaymentGateway::class, $this->gateway);

    $this->admin = User::factory()->create();
    $this->workspace = Workspace::factory()->create(['owner_id' => $this->admin->id]);
    $this->member = User::factory()->create();
    $this->clientUser = User::factory()->create();
    $this->workspace->addMember($this->member, WorkspaceRole::Member);
    $this->workspace->addMember($this->clientUser, WorkspaceRole::Client);
    foreach ([$this->admin, $this->member, $this->clientUser] as $user) {
        $user->switchWorkspace($this->workspace);
    }

    $client = Client::factory()->create(['workspace_id' => $this->workspace->id]);
    $this->project = Project::factory()->create(['client_id' => $client->id]);
    $this->project->members()->attach([$this->admin->id, $this->member->id, $this->clientUser->id]);
});

function invoicePayload(Project $project, array $overrides = []): array
{
    return [
        'project_id' => $project->id,
        'issue_date' => '2026-12-01',
        'due_date' => '2026-12-15',
        'tax_rate_bp' => 800,
        'notes' => 'Thanks!',
        'items' => [
            ['description' => 'Homepage design', 'quantity' => '1', 'unit_cents' => 500000],
            ['description' => 'Revisions', 'quantity' => '2.5', 'unit_cents' => 15000],
        ],
        ...$overrides,
    ];
}

function sentInvoice($test): Invoice
{
    $test->actingAs($test->member)->post('/invoices', invoicePayload($test->project, ['send' => true]))->assertSessionHasNoErrors();

    return Invoice::latest('id')->firstOrFail();
}

it('saves a draft with totals worked out on the server', function () {
    $this->actingAs($this->member)
        ->post('/invoices', invoicePayload($this->project, ['total_cents' => 1])) // a tampered total is ignored
        ->assertRedirect()
        ->assertSessionHas('success', 'Draft saved.');

    $invoice = Invoice::firstOrFail();
    expect($invoice->status)->toBe(InvoiceStatus::Draft)
        ->and($invoice->number)->toBeNull()
        ->and($invoice->subtotal_cents)->toBe(537500)
        ->and($invoice->tax_cents)->toBe(43000)
        ->and($invoice->total_cents)->toBe(580500)
        ->and($invoice->items->pluck('amount_cents')->all())->toBe([500000, 37500]);

    Notification::assertNothingSent();
});

it('checks the invoice before saving', function (array $overrides, string $field) {
    $this->actingAs($this->member)->post('/invoices', invoicePayload($this->project, $overrides))->assertSessionHasErrors($field);
})->with([
    'due before issue' => [['due_date' => '2026-11-01'], 'due_date'],
    'no lines' => [['items' => []], 'items'],
    'zero quantity' => [['items' => [['description' => 'x', 'quantity' => '0', 'unit_cents' => 100]]], 'items.0.quantity'],
    'three decimals' => [['items' => [['description' => 'x', 'quantity' => '1.255', 'unit_cents' => 100]]], 'items.0.quantity'],
    'negative price' => [['items' => [['description' => 'x', 'quantity' => '1', 'unit_cents' => -5]]], 'items.0.unit_cents'],
    'made-up tax rate' => [['tax_rate_bp' => 2500], 'tax_rate_bp'],
]);

it('won’t invoice a project from another workspace', function () {
    $other = Project::factory()->create(['client_id' => Client::factory()->create(['workspace_id' => Workspace::factory()->create()->id])->id]);

    $this->actingAs($this->member)->post('/invoices', invoicePayload($other))->assertSessionHasErrors('project_id');
});

it('numbers invoices in order when sent, separately for each workspace', function () {
    $first = sentInvoice($this);
    $this->actingAs($this->member)->post('/invoices', invoicePayload($this->project)); // a draft in between takes no number
    $second = sentInvoice($this);

    expect($first->number)->toBe('INV-0001')->and($second->number)->toBe('INV-0002');

    $otherAdmin = User::factory()->create();
    $otherAdmin->switchWorkspace(Workspace::factory()->create(['owner_id' => $otherAdmin->id]));
    $otherProject = Project::factory()->create(['client_id' => Client::factory()->create(['workspace_id' => $otherAdmin->current_workspace_id])->id]);
    $this->actingAs($otherAdmin)->post('/invoices', invoicePayload($otherProject, ['send' => true]));

    expect(Invoice::withoutGlobalScopes()->latest('id')->first()->number)->toBe('INV-0001');
});

it('emails the client when sent, and locks the invoice', function () {
    $invoice = sentInvoice($this);

    Notification::assertSentTo($this->clientUser, InvoiceSent::class);
    Notification::assertNotSentTo([$this->admin, $this->member], InvoiceSent::class);
    expect(Activity::where('action', 'invoice.sent')->count())->toBe(1);

    $this->actingAs($this->member)->get("/invoices/{$invoice->id}/edit")->assertForbidden();
    $this->put("/invoices/{$invoice->id}", invoicePayload($this->project))->assertForbidden();
    $this->post("/invoices/{$invoice->id}/send")->assertForbidden();
});

it('shows clients their sent invoices but never drafts', function () {
    $this->actingAs($this->member)->post('/invoices', invoicePayload($this->project));
    $draft = Invoice::firstOrFail();
    $sent = sentInvoice($this);

    $this->actingAs($this->clientUser)->get("/invoices/{$draft->id}")->assertForbidden();
    $this->get("/invoices/{$sent->id}")->assertOk()->assertInertia(fn ($page) => $page
        ->where('invoice.number', 'INV-0001')
        ->where('invoice.client_contact', null) // contact details are for the team
        ->where('can.pay', true)
        ->where('can.settle', false));

    $this->get('/invoices')->assertInertia(fn ($page) => $page->has('invoices', 1)->where('invoices.0.id', $sent->id));
});

it('hides invoices from other clients and other workspaces', function () {
    $invoice = sentInvoice($this);

    $otherClient = User::factory()->create();
    $this->workspace->addMember($otherClient, WorkspaceRole::Client);
    $otherClient->switchWorkspace($this->workspace);
    $this->actingAs($otherClient)->get("/invoices/{$invoice->id}")->assertForbidden();

    $outsider = User::factory()->create();
    $outsider->switchWorkspace(Workspace::factory()->create(['owner_id' => $outsider->id]));
    $this->actingAs($outsider)->get("/invoices/{$invoice->id}")->assertNotFound();
});

it('lets only admins record a bank transfer or void, once', function () {
    $invoice = sentInvoice($this);

    $this->actingAs($this->member)->post("/invoices/{$invoice->id}/mark-paid")->assertForbidden();
    $this->actingAs($this->admin)->post("/invoices/{$invoice->id}/mark-paid")->assertSessionHas('success', 'INV-0001 marked as paid.');
    $this->post("/invoices/{$invoice->id}/mark-paid")->assertForbidden(); // already paid
    $this->post("/invoices/{$invoice->id}/void")->assertForbidden();      // paid invoices can't be voided

    expect($invoice->fresh()->paid_via)->toBe('bank_transfer')
        ->and(Activity::where('action', 'invoice.paid')->count())->toBe(1);
    Notification::assertSentTo($this->member, InvoicePaid::class);
    Notification::assertNotSentTo([$this->admin, $this->clientUser], InvoicePaid::class);
});

it('sends the client to Stripe to pay', function () {
    $invoice = sentInvoice($this);

    $this->actingAs($this->member)->post("/invoices/{$invoice->id}/checkout")->assertForbidden(); // the team doesn't pay

    $this->actingAs($this->clientUser)
        ->post("/invoices/{$invoice->id}/checkout", [], ['X-Inertia' => 'true'])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', 'https://checkout.stripe.test/pay/cs_test_'.$invoice->id);

    expect($invoice->fresh()->stripe_checkout_session_id)->toBe('cs_test_'.$invoice->id);
});

it('explains when card payments are off', function () {
    $invoice = sentInvoice($this);
    $this->gateway->on = false;

    $this->actingAs($this->clientUser)->post("/invoices/{$invoice->id}/checkout")
        ->assertSessionHas('error', 'Card payments aren’t switched on yet. Please pay by bank transfer.');
    expect($this->gateway->checkouts)->toBeEmpty();
});

it('marks the invoice paid when Stripe confirms the payment on return', function () {
    $invoice = sentInvoice($this);
    $this->gateway->results['cs_ok'] = new CheckoutResult('cs_ok', true, $invoice->id, $invoice->total_cents, 'MYR', 'pi_123');

    $this->actingAs($this->clientUser)->get("/invoices/{$invoice->id}/payment?session_id=cs_ok")
        ->assertRedirect("/invoices/{$invoice->id}")
        ->assertSessionHas('success', 'Payment received. Thank you!');

    expect($invoice->fresh())
        ->status->toBe(InvoiceStatus::Paid)
        ->paid_via->toBe('card')
        ->paid_by->toBe($this->clientUser->id)
        ->stripe_payment_intent_id->toBe('pi_123');
});

it('never trusts a return that doesn’t match the invoice', function (Closure $result) {
    $invoice = sentInvoice($this);
    $this->gateway->results['cs_x'] = $result($invoice);

    $this->actingAs($this->clientUser)->get("/invoices/{$invoice->id}/payment?session_id=cs_x")
        ->assertSessionHas('info');

    expect($invoice->fresh()->status)->toBe(InvoiceStatus::Sent);
})->with([
    'not paid yet' => fn () => fn (Invoice $i) => new CheckoutResult('cs_x', false, $i->id, $i->total_cents, 'MYR', null),
    'less money' => fn () => fn (Invoice $i) => new CheckoutResult('cs_x', true, $i->id, $i->total_cents - 100, 'MYR', 'pi_1'),
    'another invoice' => fn () => fn (Invoice $i) => new CheckoutResult('cs_x', true, $i->id + 99, $i->total_cents, 'MYR', 'pi_1'),
    'other currency' => fn () => fn (Invoice $i) => new CheckoutResult('cs_x', true, $i->id, $i->total_cents, 'SGD', 'pi_1'),
]);
