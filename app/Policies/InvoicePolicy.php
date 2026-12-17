<?php

namespace App\Policies;

use App\Enums\InvoiceStatus;
use App\Enums\WorkspaceRole;
use App\Models\Invoice;
use App\Models\User;

class InvoicePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->currentRole() !== null;
    }

    /** Clients never see drafts, and only see invoices on their own projects. */
    public function view(User $user, Invoice $invoice): bool
    {
        if ($invoice->workspace_id !== $user->current_workspace_id) {
            return false;
        }

        return $user->currentRole()?->isStaff()
            || ($invoice->status !== InvoiceStatus::Draft && $invoice->project->members()->whereKey($user->id)->exists());
    }

    public function create(User $user): bool
    {
        return (bool) $user->currentRole()?->isStaff();
    }

    public function update(User $user, Invoice $invoice): bool
    {
        return $invoice->workspace_id === $user->current_workspace_id
            && $this->create($user)
            && $invoice->status === InvoiceStatus::Draft;
    }

    /** Recording a bank transfer or voiding: admins only, since it changes the books. */
    public function settle(User $user, Invoice $invoice): bool
    {
        return $invoice->workspace_id === $user->current_workspace_id
            && $user->currentRole() === WorkspaceRole::Admin
            && $invoice->status === InvoiceStatus::Sent;
    }

    /** The client on the project pays. */
    public function pay(User $user, Invoice $invoice): bool
    {
        return $invoice->isPayable()
            && $user->currentRole() === WorkspaceRole::Client
            && $this->view($user, $invoice);
    }

    public function delete(User $user, Invoice $invoice): bool
    {
        return $this->update($user, $invoice);
    }
}
