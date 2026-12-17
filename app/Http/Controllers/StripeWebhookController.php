<?php

namespace App\Http\Controllers;

use App\Actions\MarkInvoicePaid;
use App\Models\Invoice;
use App\Payments\StripeGateway;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;
use Stripe\Checkout\Session;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;
use UnexpectedValueException;

/**
 * Stripe tells us here when a checkout is paid. Every request must carry a valid
 * signature, and the amount must match the invoice before anything is marked paid.
 */
class StripeWebhookController extends Controller
{
    public function __invoke(Request $request, MarkInvoicePaid $markPaid): Response
    {
        $secret = config('services.stripe.webhook_secret');
        abort_if(blank($secret), 404);

        try {
            $event = Webhook::constructEvent($request->getContent(), (string) $request->header('Stripe-Signature'), $secret);
        } catch (SignatureVerificationException|UnexpectedValueException) {
            return response('Invalid signature', 400);
        }

        if (! in_array($event->type, ['checkout.session.completed', 'checkout.session.async_payment_succeeded'], true)) {
            return response('Ignored', 200);
        }

        /** @var Session $session */
        $session = $event->data->object;
        $result = StripeGateway::toResult($session);
        $invoice = $result->invoiceId ? Invoice::withoutGlobalScopes()->find($result->invoiceId) : null;

        if (! $invoice || ! $result->paid) {
            return response('Nothing to do', 200);
        }

        if ($result->amountCents !== $invoice->total_cents || $result->currency !== $invoice->currency) {
            Log::error('Stripe payment does not match invoice', ['invoice' => $invoice->id, 'session' => $result->id]);

            return response('Amount mismatch', 200); // acknowledged, so Stripe stops retrying; flagged in the log
        }

        $markPaid->handle($invoice, 'card', null, $result->paymentIntentId);

        return response('OK', 200);
    }
}
