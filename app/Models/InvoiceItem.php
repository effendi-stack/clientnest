<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InvoiceItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['description', 'quantity', 'unit_cents', 'amount_cents', 'position'];

    protected function casts(): array
    {
        return ['quantity' => 'float', 'unit_cents' => 'integer', 'amount_cents' => 'integer', 'position' => 'integer'];
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }
}
