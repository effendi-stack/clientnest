<?php

namespace App\Payments;

use App\Models\Invoice;
use Stripe\Checkout\Session;
use Stripe\StripeClient;

/**
 * Stripe Checkout: the client pays on Stripe's hosted page, so card details never
 * touch ClientNest.
 */
class StripeGateway implements PaymentGateway
{
    public function __construct(private readonly ?string $secret) {}

    public function enabled(): bool
    {
        return filled($this->secret);
    }

    public function createCheckout(Invoice $invoice, string $successUrl, string $cancelUrl): CheckoutSession
    {
        $invoice->loadMissing('project.client');

        $session = $this->client()->checkout->sessions->create([
            'mode' => 'payment',
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => strtolower($invoice->currency),
                    'unit_amount' => $invoice->total_cents,
                    'product_data' => [
                        'name' => "Invoice {$invoice->number}",
                        'description' => trim($invoice->project->name.' for '.$invoice->project->client?->name),
                    ],
                ],
            ]],
            'client_reference_id' => (string) $invoice->id,
            'metadata' => ['invoice_id' => (string) $invoice->id, 'workspace_id' => (string) $invoice->workspace_id],
            'payment_intent_data' => ['metadata' => ['invoice_id' => (string) $invoice->id]],
            'success_url' => $successUrl.(str_contains($successUrl, '?') ? '&' : '?').'session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => $cancelUrl,
            'expires_at' => now()->addMinutes(60)->timestamp,
        ], [
            // Clicking Pay twice within a minute reuses the same Stripe session.
            'idempotency_key' => "invoice-{$invoice->id}-{$invoice->total_cents}-".now()->format('YmdHi'),
        ]);

        return new CheckoutSession($session->id, $session->url);
    }

    public function findCheckout(string $id): ?CheckoutResult
    {
        return self::toResult($this->client()->checkout->sessions->retrieve($id));
    }

    public static function toResult(Session $session): CheckoutResult
    {
        return new CheckoutResult(
            id: $session->id,
            paid: $session->payment_status === 'paid',
            invoiceId: isset($session->metadata['invoice_id']) ? (int) $session->metadata['invoice_id'] : null,
            amountCents: (int) $session->amount_total,
            currency: strtoupper((string) $session->currency),
            paymentIntentId: is_string($session->payment_intent) ? $session->payment_intent : $session->payment_intent?->id,
        );
    }

    private function client(): StripeClient
    {
        return new StripeClient($this->secret);
    }
}
