<?php

namespace App\Actions;

use App\Enums\InvoiceStatus;
use App\Models\Activity;
use App\Models\Invoice;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\InvoiceSent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class SendInvoice
{
    public function handle(Invoice $invoice, User $sender): Invoice
    {
        $invoice = DB::transaction(function () use ($invoice) {
            // Lock the workspace so two invoices sent at once can't get the same number.
            Workspace::whereKey($invoice->workspace_id)->lockForUpdate()->first();
            $invoice = Invoice::withoutGlobalScopes()->whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            abort_unless($invoice->status === InvoiceStatus::Draft, 409, 'This invoice has already been sent.');
            abort_if($invoice->total_cents <= 0, 422, 'Add at least one line with an amount before sending.');

            $invoice->update([
                'status' => InvoiceStatus::Sent,
                'sent_at' => now(),
                'sequence' => (int) Invoice::withoutGlobalScopes()->where('workspace_id', $invoice->workspace_id)->max('sequence') + 1,
            ]);

            return $invoice;
        });

        $project = $invoice->project;
        Activity::record('invoice.sent', $project, $invoice, ['number' => $invoice->number, 'total' => $invoice->total_cents], $sender);

        $clients = $project->members()->get()->filter(fn (User $m) => $m->roleIn($project->workspace_id)?->isStaff() === false);
        Notification::send($clients, new InvoiceSent($invoice));

        return $invoice;
    }
}
