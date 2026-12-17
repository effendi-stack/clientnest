<?php

namespace App\Notifications;

use App\Models\Invoice;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Number;

class InvoiceSent extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Invoice $invoice) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $invoice = $this->invoice;
        $project = $invoice->project()->withoutGlobalScopes()->first();
        $amount = Number::currency($invoice->total_cents / 100, in: $invoice->currency, locale: 'en_MY');

        return (new MailMessage)
            ->subject("Invoice {$invoice->number} for {$project->name}: {$amount}")
            ->greeting('Hi '.str($notifiable->name)->before(' ').',')
            ->line("Here is invoice {$invoice->number} for {$project->name}.")
            ->line("Amount due: {$amount}, by {$invoice->due_date->format('j M Y')}.")
            ->action('View and pay', route('invoices.show', $invoice->id));
    }
}
