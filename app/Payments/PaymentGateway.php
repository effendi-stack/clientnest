<?php

namespace App\Payments;

use App\Models\Invoice;

/**
 * Where clients pay invoices. Stripe in the app; a fake in tests, so the suite never
 * calls a real payment provider.
 */
interface PaymentGateway
{
    /** False when no keys are configured: the app then hides card payments. */
    public function enabled(): bool;

    public function createCheckout(Invoice $invoice, string $successUrl, string $cancelUrl): CheckoutSession;

    /** Look a checkout up at the provider (never trust the browser's word that it was paid). */
    public function findCheckout(string $id): ?CheckoutResult;
}
