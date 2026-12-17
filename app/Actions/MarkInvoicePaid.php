<?php

namespace App\Actions;

use App\Enums\InvoiceStatus;
use App\Models\Activity;
use App\Models\Invoice;
use App\Models\User;
use App\Notifications\InvoicePaid;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

/**
 * Safe to call more than once for the same payment (Stripe retries webhooks, and the
 * return page checks too): only the first call changes anything.
 */
class MarkInvoicePaid
{
    /** @return bool Whether this call marked it paid. */
    public function handle(Invoice $invoice, string $via, ?User $by = null, ?string $paymentIntentId = null): bool
    {
        $changed = DB::transaction(function () use (&$invoice, $via, $by, $paymentIntentId) {
            $invoice = Invoice::withoutGlobalScopes()->whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if ($invoice->status !== InvoiceStatus::Sent) {
                return false;
            }

            $invoice->update([
                'status' => InvoiceStatus::Paid,
                'paid_at' => now(),
                'paid_via' => $via,
                'paid_by' => $by?->id,
                'stripe_payment_intent_id' => $paymentIntentId,
            ]);

            return true;
        });

        if (! $changed) {
            return false;
        }

        $project = $invoice->project()->withoutGlobalScopes()->first();
        Activity::record('invoice.paid', $project, $invoice, ['number' => $invoice->number, 'total' => $invoice->total_cents, 'via' => $via], $by);

        $team = $project->members()->get()->filter(fn (User $m) => $m->roleIn($project->workspace_id)?->isStaff() && $m->id !== $by?->id);
        Notification::send($team, new InvoicePaid($invoice));

        return true;
    }
}
