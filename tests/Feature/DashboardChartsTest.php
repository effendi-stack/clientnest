<?php

use App\Enums\InvoiceStatus;
use App\Enums\WorkspaceRole;
use App\Models\Client;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo('2026-12-17 10:00');

    $this->admin = User::factory()->create();
    $this->workspace = Workspace::factory()->create(['owner_id' => $this->admin->id]);
    $this->clientUser = User::factory()->create();
    $this->workspace->addMember($this->clientUser, WorkspaceRole::Client);
    $this->admin->switchWorkspace($this->workspace);
    $this->clientUser->switchWorkspace($this->workspace);

    $client = Client::factory()->create(['workspace_id' => $this->workspace->id]);
    $this->project = Project::factory()->create(['workspace_id' => $this->workspace->id, 'client_id' => $client->id, 'status' => 'review']);
    $this->project->members()->attach([$this->admin->id, $this->clientUser->id]);

    $invoice = fn (InvoiceStatus $status, string $issued, int $total, ?int $workspaceId = null) => Invoice::withoutGlobalScopes()->forceCreate([
        'workspace_id' => $workspaceId ?? $this->workspace->id, 'project_id' => $this->project->id,
        'status' => $status, 'issue_date' => $issued, 'due_date' => $issued,
        'subtotal_cents' => $total, 'tax_cents' => 0, 'total_cents' => $total,
    ]);

    $invoice(InvoiceStatus::Paid, '2026-07-03', 100000);
    $invoice(InvoiceStatus::Paid, '2026-12-02', 50000);
    $invoice(InvoiceStatus::Sent, '2026-12-10', 20000);
    $invoice(InvoiceStatus::Draft, '2026-12-11', 99900); // not invoiced yet
    $invoice(InvoiceStatus::Void, '2026-11-11', 88800); // cancelled
    $invoice(InvoiceStatus::Paid, '2026-06-30', 77700); // older than six months
    $invoice(InvoiceStatus::Paid, '2026-12-05', 66600, Workspace::factory()->create()->id); // someone else's
});

it('charts six months of invoiced money, split into paid and waiting', function () {
    $this->actingAs($this->admin)->get('/dashboard')->assertInertia(fn (Assert $page) => $page
        ->missing('revenue') // deferred: the page paints first
        ->where('pipeline.2', ['status' => 'review', 'count' => 1])
        ->loadDeferredProps('insights', fn (Assert $reload) => $reload
            ->has('revenue', 6)
            ->where('revenue.0', ['month' => '2026-07', 'paid' => 100000, 'awaiting' => 0])
            ->where('revenue.4', ['month' => '2026-11', 'paid' => 0, 'awaiting' => 0])
            ->where('revenue.5', ['month' => '2026-12', 'paid' => 50000, 'awaiting' => 20000])
        )
    );
});

it('never shows the agency’s revenue to clients', function () {
    $this->actingAs($this->clientUser)->get('/dashboard')->assertInertia(fn (Assert $page) => $page
        ->has('pipeline', 4)
        ->loadDeferredProps('insights', fn (Assert $reload) => $reload
            ->where('revenue', null)
            ->has('replyTime')
        )
    );
});
