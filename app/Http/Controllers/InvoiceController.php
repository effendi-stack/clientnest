<?php

namespace App\Http\Controllers;

use App\Actions\MarkInvoicePaid;
use App\Actions\SaveInvoice;
use App\Actions\SendInvoice;
use App\Enums\InvoiceStatus;
use App\Http\Requests\InvoiceRequest;
use App\Models\Activity;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Project;
use App\Payments\PaymentGateway;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Stripe\Exception\ApiErrorException;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class InvoiceController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Invoice::class);
        $user = $request->user();

        $invoices = Invoice::visibleTo($user)
            ->with('project.client')
            ->orderByRaw("case status when 'draft' then 0 when 'sent' then 1 else 2 end")
            ->orderByDesc('due_date')
            ->orderByDesc('id')
            ->get();

        $open = $invoices->where('status', InvoiceStatus::Sent);

        return Inertia::render('invoices/index', [
            'invoices' => $invoices->map->toSummary()->values(),
            'stats' => [
                'outstanding' => $open->sum('total_cents'),
                'overdue' => $open->filter->isOverdue()->sum('total_cents'),
                'overdue_count' => $open->filter->isOverdue()->count(),
                'paid_30d' => $invoices->where('status', InvoiceStatus::Paid)->where('paid_at', '>=', now()->subDays(30))->sum('total_cents'),
            ],
            'can' => ['create' => $user->can('create', Invoice::class)],
        ]);
    }

    public function create(Request $request): Response
    {
        $this->authorize('create', Invoice::class);

        return Inertia::render('invoices/form', [
            'invoice' => null,
            'projects' => $this->projectOptions(),
            'defaults' => [
                'project_id' => $request->integer('project') ?: null,
                'issue_date' => today()->toDateString(),
                'due_date' => today()->addDays(14)->toDateString(),
            ],
        ]);
    }

    public function store(InvoiceRequest $request, SaveInvoice $save, SendInvoice $send): RedirectResponse
    {
        $this->authorize('create', Invoice::class);

        $invoice = $save->handle($request->user(), $request->invoiceData());

        if ($request->boolean('send')) {
            $invoice = $send->handle($invoice, $request->user());

            return to_route('invoices.show', $invoice)->with('success', "{$invoice->number} sent to the client.");
        }

        return to_route('invoices.show', $invoice)->with('success', 'Draft saved.');
    }

    public function show(Request $request, Invoice $invoice, PaymentGateway $payments): Response
    {
        $this->authorize('view', $invoice);
        $user = $request->user();
        $invoice->load(['project.client', 'items', 'creator:id,name', 'payer:id,name']);

        if ($request->query('checkout') === 'cancelled') {
            session()->now('info', 'Payment cancelled. Nothing was charged.');
        }

        return Inertia::render('invoices/show', [
            'invoice' => [
                ...$invoice->toSummary(),
                'subtotal_cents' => $invoice->subtotal_cents,
                'tax_cents' => $invoice->tax_cents,
                'tax_rate_bp' => $invoice->tax_rate_bp,
                'notes' => $invoice->notes,
                'sent_at' => $invoice->sent_at?->toIso8601String(),
                'paid_via' => $invoice->paid_via,
                'payer' => $invoice->payer?->only(['id', 'name']),
                'voided_at' => $invoice->voided_at?->toIso8601String(),
                'items' => $invoice->items->map(fn (InvoiceItem $i) => $i->only(['id', 'description', 'quantity', 'unit_cents', 'amount_cents'])),
                'client_contact' => $user->can('create', Invoice::class) ? $invoice->project->client?->only(['contact_name', 'contact_email']) : null,
            ],
            'from' => ['name' => $request->user()->currentWorkspace?->name],
            'history' => Activity::query()
                ->whereMorphedTo('subject', $invoice)
                ->with('user:id,name')
                ->latest()
                ->latest('id')
                ->get()
                ->map->toFeedItem(),
            'can' => [
                'update' => $user->can('update', $invoice),
                'settle' => $user->can('settle', $invoice),
                'pay' => $user->can('pay', $invoice),
                'delete' => $user->can('delete', $invoice),
            ],
            'cardPayments' => $payments->enabled(),
        ]);
    }

    public function edit(Invoice $invoice): Response
    {
        $this->authorize('update', $invoice);
        $invoice->load('items');

        return Inertia::render('invoices/form', [
            'invoice' => [
                'id' => $invoice->id,
                'project_id' => $invoice->project_id,
                'issue_date' => $invoice->issue_date->toDateString(),
                'due_date' => $invoice->due_date->toDateString(),
                'tax_rate_bp' => $invoice->tax_rate_bp,
                'notes' => $invoice->notes,
                'items' => $invoice->items->map(fn (InvoiceItem $i) => $i->only(['description', 'quantity', 'unit_cents'])),
            ],
            'projects' => $this->projectOptions(),
            'defaults' => null,
        ]);
    }

    public function update(InvoiceRequest $request, Invoice $invoice, SaveInvoice $save, SendInvoice $send): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $invoice = $save->handle($request->user(), $request->invoiceData(), $invoice);

        if ($request->boolean('send')) {
            $invoice = $send->handle($invoice, $request->user());

            return to_route('invoices.show', $invoice)->with('success', "{$invoice->number} sent to the client.");
        }

        return to_route('invoices.show', $invoice)->with('success', 'Draft saved.');
    }

    public function send(Request $request, Invoice $invoice, SendInvoice $send): RedirectResponse
    {
        $this->authorize('update', $invoice);

        if ($invoice->total_cents <= 0) {
            return back()->with('error', 'Add at least one line with an amount before sending.');
        }

        $invoice = $send->handle($invoice, $request->user());

        return back()->with('success', "{$invoice->number} sent to the client.");
    }

    public function destroy(Invoice $invoice): RedirectResponse
    {
        $this->authorize('delete', $invoice);
        $invoice->delete();

        return to_route('invoices.index')->with('success', 'Draft deleted.');
    }

    /** Record a payment that arrived another way, such as a bank transfer. */
    public function markPaid(Request $request, Invoice $invoice, MarkInvoicePaid $markPaid): RedirectResponse
    {
        $this->authorize('settle', $invoice);
        $markPaid->handle($invoice, 'bank_transfer', $request->user());

        return back()->with('success', "{$invoice->number} marked as paid.");
    }

    public function void(Request $request, Invoice $invoice): RedirectResponse
    {
        $this->authorize('settle', $invoice);

        $invoice->update(['status' => InvoiceStatus::Void, 'voided_at' => now()]);
        Activity::record('invoice.voided', $invoice->project, $invoice, ['number' => $invoice->number, 'total' => $invoice->total_cents]);

        return back()->with('success', "{$invoice->number} voided. The client can no longer pay it.");
    }

    /** Send the client to Stripe's hosted payment page. */
    public function checkout(Invoice $invoice, PaymentGateway $payments): HttpResponse
    {
        $this->authorize('pay', $invoice);

        if (! $payments->enabled()) {
            return back()->with('error', 'Card payments aren’t switched on yet. Please pay by bank transfer.');
        }

        try {
            $session = $payments->createCheckout(
                $invoice,
                successUrl: route('invoices.payment-return', $invoice),
                cancelUrl: route('invoices.show', [$invoice, 'checkout' => 'cancelled']),
            );
        } catch (ApiErrorException $e) {
            Log::warning('Stripe checkout failed', ['invoice' => $invoice->id, 'error' => $e->getMessage()]);

            return back()->with('error', 'We couldn’t reach the payment provider. Please try again in a minute.');
        }

        $invoice->update(['stripe_checkout_session_id' => $session->id]);

        return Inertia::location($session->url);
    }

    /**
     * Stripe sends the client back here. The webhook is what marks invoices paid, but we
     * also ask Stripe directly so the client sees "Paid" straight away (and so local
     * development works without forwarding webhooks).
     */
    public function paymentReturn(Request $request, Invoice $invoice, PaymentGateway $payments, MarkInvoicePaid $markPaid): RedirectResponse
    {
        $this->authorize('view', $invoice);
        $sessionId = (string) $request->query('session_id');

        if ($invoice->status === InvoiceStatus::Sent && $sessionId !== '' && $payments->enabled()) {
            $result = rescue(fn () => $payments->findCheckout($sessionId), report: false);

            if ($result && $result->paid && $result->invoiceId === $invoice->id
                && $result->amountCents === $invoice->total_cents && $result->currency === $invoice->currency) {
                $markPaid->handle($invoice, 'card', $request->user(), $result->paymentIntentId);
            }
        }

        $invoice->refresh();

        return to_route('invoices.show', $invoice)->with(
            $invoice->status === InvoiceStatus::Paid ? 'success' : 'info',
            $invoice->status === InvoiceStatus::Paid
                ? 'Payment received. Thank you!'
                : 'Your payment is being confirmed. This page will show Paid once it clears.',
        );
    }

    /** @return array<int, array{id: int, name: string, client: ?string}> */
    private function projectOptions(): array
    {
        return Project::with('client:id,name')->orderBy('name')->get()
            ->map(fn (Project $p) => ['id' => $p->id, 'name' => $p->name, 'client' => $p->client?->name])
            ->all();
    }
}
