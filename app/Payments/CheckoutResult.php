<?php

namespace App\Payments;

final readonly class CheckoutResult
{
    public function __construct(
        public string $id,
        public bool $paid,
        public ?int $invoiceId,
        public int $amountCents,
        public string $currency,
        public ?string $paymentIntentId,
    ) {}
}
