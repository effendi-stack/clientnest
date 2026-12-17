<?php

namespace App\Support;

/**
 * Invoice arithmetic in whole sen, never floats. The invoice editor in the browser
 * (resources/js/lib/invoice-math.ts) uses the same steps, so its preview always matches.
 */
final class InvoiceMath
{
    /** Quantity (up to 2 decimals) × unit price, rounded half up to the nearest sen. */
    public static function lineAmount(string|float|int $quantity, int $unitCents): int
    {
        $hundredths = (int) round((float) $quantity * 100);

        return intdiv($hundredths * $unitCents + 50, 100);
    }

    /** Tax on the subtotal, in basis points (800 = 8%), rounded half up. */
    public static function tax(int $subtotalCents, int $rateBp): int
    {
        return intdiv($subtotalCents * $rateBp + 5000, 10000);
    }

    /**
     * @param  array<int, array{quantity: string|float|int, unit_cents: int}>  $items
     * @return array{subtotal_cents: int, tax_cents: int, total_cents: int}
     */
    public static function totals(array $items, int $rateBp): array
    {
        $subtotal = array_sum(array_map(fn (array $i) => self::lineAmount($i['quantity'], (int) $i['unit_cents']), $items));
        $tax = self::tax($subtotal, $rateBp);

        return ['subtotal_cents' => $subtotal, 'tax_cents' => $tax, 'total_cents' => $subtotal + $tax];
    }
}
