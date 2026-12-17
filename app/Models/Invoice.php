<?php

namespace App\Models;

use App\Enums\InvoiceStatus;
use App\Enums\WorkspaceRole;
use App\Models\Concerns\BelongsToWorkspace;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Invoice extends Model
{
    use BelongsToWorkspace;

    protected $fillable = [
        'project_id', 'created_by', 'sequence', 'status', 'issue_date', 'due_date', 'currency', 'tax_rate_bp',
        'subtotal_cents', 'tax_cents', 'total_cents', 'notes', 'sent_at', 'paid_at', 'paid_via', 'paid_by', 'voided_at',
        'stripe_checkout_session_id', 'stripe_payment_intent_id',
    ];

    protected function casts(): array
    {
        return [
            'status' => InvoiceStatus::class,
            'issue_date' => 'date',
            'due_date' => 'date',
            'sequence' => 'integer',
            'tax_rate_bp' => 'integer',
            'subtotal_cents' => 'integer',
            'tax_cents' => 'integer',
            'total_cents' => 'integer',
            'sent_at' => 'datetime',
            'paid_at' => 'datetime',
            'voided_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(InvoiceItem::class)->orderBy('position');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function payer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }

    /** "INV-0007", or null while it is still a draft. */
    protected function number(): Attribute
    {
        return Attribute::get(fn () => $this->sequence ? sprintf('INV-%04d', $this->sequence) : null);
    }

    public function isOverdue(): bool
    {
        return $this->status === InvoiceStatus::Sent && $this->due_date->isBefore(today());
    }

    /** What people see: "overdue" is a sent invoice past its due date, not a stored state. */
    public function displayStatus(): string
    {
        return $this->isOverdue() ? 'overdue' : $this->status->value;
    }

    public function isPayable(): bool
    {
        return $this->status === InvoiceStatus::Sent && $this->total_cents > 0;
    }

    /** Staff see every invoice; clients see sent, paid or void invoices on their own projects. */
    public function scopeVisibleTo(Builder $query, User $user): void
    {
        if ($user->currentRole() === WorkspaceRole::Client) {
            $query->where('status', '!=', InvoiceStatus::Draft->value)
                ->whereHas('project.members', fn (Builder $q) => $q->whereKey($user->id));
        }
    }

    /** @return array<string, mixed> */
    public function toSummary(): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->displayStatus(),
            'issue_date' => $this->issue_date->toDateString(),
            'due_date' => $this->due_date->toDateString(),
            'total_cents' => $this->total_cents,
            'currency' => $this->currency,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'project' => $this->project ? [
                'id' => $this->project->id,
                'name' => $this->project->name,
                'client' => $this->project->client?->name,
            ] : null,
        ];
    }
}
