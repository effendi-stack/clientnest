<?php

namespace App\Actions;

use App\Enums\InvoiceStatus;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\User;
use App\Support\InvoiceMath;
use Illuminate\Support\Facades\DB;

/** Creates or updates a draft. Totals are always worked out here, never taken from the browser. */
class SaveInvoice
{
    /**
     * @param  array{project_id: int, issue_date: string, due_date: string, tax_rate_bp: int, notes: ?string,
     *     items: array<int, array{description: string, quantity: string|float, unit_cents: int}>}  $data
     */
    public function handle(User $user, array $data, ?Invoice $invoice = null): Invoice
    {
        abort_if($invoice && $invoice->status !== InvoiceStatus::Draft, 409, 'Only drafts can be edited.');

        return DB::transaction(function () use ($user, $data, $invoice) {
            $project = Project::findOrFail($data['project_id']);
            $items = array_values($data['items']);

            $invoice ??= new Invoice(['created_by' => $user->id, 'status' => InvoiceStatus::Draft]);
            $invoice->fill([
                'project_id' => $project->id,
                'issue_date' => $data['issue_date'],
                'due_date' => $data['due_date'],
                'tax_rate_bp' => $data['tax_rate_bp'],
                'notes' => $data['notes'] ?? null,
                ...InvoiceMath::totals($items, $data['tax_rate_bp']),
            ]);
            $invoice->workspace_id ??= $project->workspace_id;
            $invoice->save();

            $invoice->items()->delete();
            $invoice->items()->createMany(array_map(fn (array $item, int $i) => [
                'description' => trim($item['description']),
                'quantity' => $item['quantity'],
                'unit_cents' => $item['unit_cents'],
                'amount_cents' => InvoiceMath::lineAmount($item['quantity'], $item['unit_cents']),
                'position' => $i,
            ], $items, array_keys($items)));

            return $invoice->load('items');
        });
    }
}
