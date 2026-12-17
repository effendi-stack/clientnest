<?php

use App\Support\InvoiceMath;

it('rounds each line half up to the nearest sen', function (string $qty, int $unit, int $expected) {
    expect(InvoiceMath::lineAmount($qty, $unit))->toBe($expected);
})->with([
    'whole numbers' => ['3', 65000, 195000],
    'half a sen rounds up' => ['1.5', 333, 500],
    'just under half rounds down' => ['0.33', 101, 33],
    'two decimals of quantity' => ['2.25', 12000, 27000],
    'float noise does not leak' => ['0.1', 30, 3],
]);

it('works out SST on the subtotal, not per line', function () {
    $totals = InvoiceMath::totals([
        ['quantity' => '1', 'unit_cents' => 1005],
        ['quantity' => '1', 'unit_cents' => 1005],
    ], 800);

    // 8% of 20.10 is 1.608, so 1.61. Rounding each line first would give 0.80 + 0.80 = 1.60.
    expect($totals)->toBe(['subtotal_cents' => 2010, 'tax_cents' => 161, 'total_cents' => 2171]);
});
