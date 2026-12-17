/**
 * The same arithmetic as app/Support/InvoiceMath.php, so the editor's preview always
 * matches what gets saved. Everything stays in whole sen.
 */
export function lineAmount(quantity: number, unitCents: number): number {
    const hundredths = Math.round(quantity * 100);
    return Math.floor((hundredths * unitCents + 50) / 100);
}

export function tax(subtotalCents: number, rateBp: number): number {
    return Math.floor((subtotalCents * rateBp + 5000) / 10000);
}

export function totals(items: { quantity: number; unit_cents: number }[], rateBp: number) {
    const subtotal = items.reduce((sum, i) => sum + lineAmount(i.quantity, i.unit_cents), 0);
    const taxCents = tax(subtotal, rateBp);
    return { subtotal, tax: taxCents, total: subtotal + taxCents };
}

/** "1,500.50" or "1500.5" → 150050 sen. Returns null for anything that isn't a price. */
export function parsePrice(value: string): number | null {
    const clean = value.replace(/[,\s]/g, '').replace(/^RM/i, '');
    if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
    const [whole, fraction = ''] = clean.split('.');
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** 150050 → "1,500.50" for an input field. */
export const priceInput = (cents: number) => (cents / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const exact = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR', minimumFractionDigits: 2 });

/** Invoices show every sen: RM 1,500.50 */
export const formatMoneyExact = (cents: number) => exact.format(cents / 100);
