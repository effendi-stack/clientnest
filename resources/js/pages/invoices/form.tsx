import { FormField } from '@/components/form-field';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { formatMoneyExact, lineAmount, parsePrice, priceInput, totals } from '@/lib/invoice-math';
import { cn } from '@/lib/utils';
import { type ProjectOption } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle, Plus, Send, X } from 'lucide-react';
import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';

interface Props {
    invoice: {
        id: number;
        project_id: number;
        issue_date: string;
        due_date: string;
        tax_rate_bp: number;
        notes: string | null;
        items: { description: string; quantity: number; unit_cents: number }[];
    } | null;
    projects: ProjectOption[];
    defaults: { project_id: number | null; issue_date: string; due_date: string } | null;
}

interface Row {
    key: number;
    description: string;
    quantity: string;
    price: string;
}

let nextKey = 1;
const blankRow = (): Row => ({ key: nextKey++, description: '', quantity: '1', price: '' });

const addDays = (date: string, days: number) => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function InvoiceForm({ invoice, projects, defaults }: Props) {
    const editing = invoice !== null;
    const { data, setData, transform, post, put, processing, errors } = useForm({
        project_id: invoice?.project_id ?? defaults?.project_id ?? null,
        issue_date: invoice?.issue_date ?? defaults?.issue_date ?? '',
        due_date: invoice?.due_date ?? defaults?.due_date ?? '',
        tax_rate_bp: invoice?.tax_rate_bp ?? 0,
        notes: invoice?.notes ?? '',
        rows: invoice?.items.map((i) => ({
            key: nextKey++,
            description: i.description,
            quantity: String(i.quantity),
            price: priceInput(i.unit_cents),
        })) ?? [blankRow()],
        send: false,
    });

    const descriptionRefs = useRef(new Map<number, HTMLInputElement>());
    const focusKey = useRef<number | null>(null);

    // After "add line", put the cursor in the new line's description.
    useEffect(() => {
        if (focusKey.current) {
            descriptionRefs.current.get(focusKey.current)?.focus();
            focusKey.current = null;
        }
    }, [data.rows.length]);

    const parsed = data.rows.map((r) => ({ quantity: Number(r.quantity), unit_cents: parsePrice(r.price) }));
    const priceInvalid = (i: number) => data.rows[i].price.trim() !== '' && parsed[i].unit_cents === null;
    const sums = totals(
        parsed.map((p) => ({ quantity: Number.isFinite(p.quantity) ? p.quantity : 0, unit_cents: p.unit_cents ?? 0 })),
        data.tax_rate_bp,
    );

    const updateRow = (key: number, patch: Partial<Row>) =>
        setData(
            'rows',
            data.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)),
        );
    const addRow = () => {
        const row = blankRow();
        focusKey.current = row.key;
        setData('rows', [...data.rows, row]);
    };
    const removeRow = (key: number) => setData('rows', data.rows.length > 1 ? data.rows.filter((r) => r.key !== key) : [blankRow()]);

    const onPriceKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === 'Enter' && index === data.rows.length - 1) {
            e.preventDefault();
            addRow();
        }
    };

    const submit = (send: boolean) => (e?: FormEvent) => {
        e?.preventDefault();
        transform((d) => ({
            project_id: d.project_id,
            issue_date: d.issue_date,
            due_date: d.due_date,
            tax_rate_bp: d.tax_rate_bp,
            notes: d.notes || null,
            send,
            items: d.rows
                // A completely empty extra line at the end is ignored rather than rejected.
                .filter((r, i, all) => !(i === all.length - 1 && all.length > 1 && !r.description.trim() && !r.price.trim()))
                .map((r) => ({ description: r.description, quantity: r.quantity, unit_cents: parsePrice(r.price) ?? r.price })),
        }));
        const url = editing ? route('invoices.update', invoice.id) : route('invoices.store');
        (editing ? put : post)(url, { preserveScroll: true });
    };

    const err = errors as Record<string, string | undefined>;
    const itemError = (i: number, field: string) => err[`items.${i}.${field}`];

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Invoices', href: '/invoices' },
                { title: editing ? 'Edit draft' : 'New invoice', href: editing ? `/invoices/${invoice.id}/edit` : '/invoices/create' },
            ]}
        >
            <Head title={editing ? 'Edit draft' : 'New invoice'} />
            <PageContainer>
                <PageHeader
                    title={editing ? 'Edit draft' : 'New invoice'}
                    description="Drafts are only visible to your team. The invoice number is given when you send it."
                />

                <form onSubmit={submit(false)} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
                    <div className="bg-card space-y-8 rounded-lg border p-4 sm:p-6">
                        <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr_1fr]">
                            <FormField label="Project" error={errors.project_id}>
                                {(field) => (
                                    <Select
                                        value={data.project_id ? String(data.project_id) : undefined}
                                        onValueChange={(v) => setData('project_id', Number(v))}
                                    >
                                        <SelectTrigger {...field}>
                                            <SelectValue placeholder="Choose a project" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {projects.map((p) => (
                                                <SelectItem key={p.id} value={String(p.id)}>
                                                    {p.name}
                                                    {p.client && <span className="text-muted-foreground"> for {p.client}</span>}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            </FormField>
                            <FormField label="Issue date" error={errors.issue_date}>
                                {(field) => (
                                    <Input {...field} type="date" value={data.issue_date} onChange={(e) => setData('issue_date', e.target.value)} />
                                )}
                            </FormField>
                            <div className="space-y-2">
                                <FormField label="Due date" error={errors.due_date}>
                                    {(field) => (
                                        <Input {...field} type="date" value={data.due_date} onChange={(e) => setData('due_date', e.target.value)} />
                                    )}
                                </FormField>
                                <div className="flex gap-1" role="group" aria-label="Payment terms">
                                    {[7, 14, 30].map((days) => {
                                        const target = data.issue_date ? addDays(data.issue_date, days) : '';
                                        return (
                                            <button
                                                key={days}
                                                type="button"
                                                disabled={!data.issue_date}
                                                onClick={() => setData('due_date', target)}
                                                aria-pressed={data.due_date === target}
                                                className={cn(
                                                    'rounded-full border px-2 py-0.5 text-xs transition-colors',
                                                    data.due_date === target
                                                        ? 'bg-primary text-primary-foreground border-primary'
                                                        : 'text-muted-foreground hover:text-foreground',
                                                )}
                                            >
                                                {days} days
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <fieldset>
                            <legend className="text-sm font-medium">Lines</legend>
                            {err.items && <p className="text-destructive mt-1 text-sm">{err.items}</p>}

                            <div
                                className="text-muted-foreground mt-3 hidden grid-cols-[minmax(0,1fr)_5rem_8rem_7rem_2rem] gap-2 text-xs sm:grid"
                                aria-hidden="true"
                            >
                                <span>Description</span>
                                <span className="text-right">Qty</span>
                                <span className="text-right">Unit price (RM)</span>
                                <span className="text-right">Amount</span>
                            </div>

                            <ol className="mt-2 space-y-3 sm:space-y-2">
                                {data.rows.map((row, i) => {
                                    const qty = Number(row.quantity);
                                    const amount =
                                        parsed[i].unit_cents !== null && Number.isFinite(qty) ? lineAmount(qty, parsed[i].unit_cents!) : null;
                                    const rowErrors = [
                                        itemError(i, 'description'),
                                        itemError(i, 'quantity'),
                                        priceInvalid(i) ? 'Enter a price like 1,500 or 1500.50.' : itemError(i, 'unit_cents'),
                                    ].filter(Boolean);

                                    return (
                                        <li
                                            key={row.key}
                                            className="grid grid-cols-[minmax(0,1fr)_2rem] gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_8rem_7rem_2rem] sm:items-start"
                                        >
                                            <Input
                                                ref={(el) => {
                                                    if (el) descriptionRefs.current.set(row.key, el);
                                                    else descriptionRefs.current.delete(row.key);
                                                }}
                                                aria-label={`Line ${i + 1} description`}
                                                placeholder="Homepage design, two rounds of changes"
                                                value={row.description}
                                                onChange={(e) => updateRow(row.key, { description: e.target.value })}
                                                aria-invalid={itemError(i, 'description') ? true : undefined}
                                                className="max-sm:order-1"
                                            />
                                            <div className="col-span-2 grid grid-cols-[5rem_minmax(0,1fr)_7rem] gap-2 max-sm:order-3 sm:contents">
                                                <Input
                                                    aria-label={`Line ${i + 1} quantity`}
                                                    inputMode="decimal"
                                                    value={row.quantity}
                                                    onChange={(e) => updateRow(row.key, { quantity: e.target.value })}
                                                    aria-invalid={itemError(i, 'quantity') ? true : undefined}
                                                    className="tabular text-right"
                                                />
                                                <Input
                                                    aria-label={`Line ${i + 1} unit price in ringgit`}
                                                    inputMode="decimal"
                                                    placeholder="0.00"
                                                    value={row.price}
                                                    onChange={(e) => updateRow(row.key, { price: e.target.value })}
                                                    onBlur={() =>
                                                        parsed[i].unit_cents !== null &&
                                                        updateRow(row.key, { price: priceInput(parsed[i].unit_cents!) })
                                                    }
                                                    onKeyDown={(e) => onPriceKeyDown(e, i)}
                                                    aria-invalid={priceInvalid(i) || itemError(i, 'unit_cents') ? true : undefined}
                                                    className="tabular text-right"
                                                />
                                                <output
                                                    className="tabular flex h-9 items-center justify-end text-sm"
                                                    aria-label={`Line ${i + 1} amount`}
                                                >
                                                    {amount !== null ? formatMoneyExact(amount) : '—'}
                                                </output>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="text-muted-foreground max-sm:order-2"
                                                onClick={() => removeRow(row.key)}
                                                aria-label={`Remove line ${i + 1}`}
                                            >
                                                <X />
                                            </Button>
                                            {rowErrors.length > 0 && (
                                                <p className="text-destructive col-span-full text-xs max-sm:order-4">{rowErrors[0]}</p>
                                            )}
                                        </li>
                                    );
                                })}
                            </ol>

                            <Button type="button" variant="ghost" size="sm" className="mt-3 -ml-2" onClick={addRow}>
                                <Plus /> Add line
                            </Button>
                            <p className="text-muted-foreground text-xs">Tip: press Enter in the last price to add another line.</p>
                        </fieldset>

                        <FormField label="Notes for the client" optional error={errors.notes}>
                            {(field) => (
                                <Textarea
                                    {...field}
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="Bank transfer to Maybank 5140 1234 5678, Studio Lantern Sdn Bhd."
                                    className="min-h-20"
                                />
                            )}
                        </FormField>
                    </div>

                    <aside className="bg-card space-y-4 rounded-lg border p-4 sm:p-6 lg:sticky lg:top-4">
                        <dl className="tabular grid grid-cols-[1fr_auto] gap-y-2 text-sm">
                            <dt className="text-muted-foreground">Subtotal</dt>
                            <dd className="text-right">{formatMoneyExact(sums.subtotal)}</dd>
                            <dt className="text-muted-foreground flex items-center gap-2">
                                <Checkbox
                                    id="sst"
                                    checked={data.tax_rate_bp === 800}
                                    onCheckedChange={(checked) => setData('tax_rate_bp', checked === true ? 800 : 0)}
                                />
                                <Label htmlFor="sst" className="font-normal">
                                    Add 8% SST
                                </Label>
                            </dt>
                            <dd className="text-right">{formatMoneyExact(sums.tax)}</dd>
                            <dt className="border-t pt-3 font-semibold">Total</dt>
                            <dd className="border-t pt-3 text-right text-lg font-semibold">{formatMoneyExact(sums.total)}</dd>
                        </dl>

                        <div className="grid gap-2">
                            <Button type="button" onClick={() => submit(true)()} disabled={processing || sums.total <= 0}>
                                {processing ? <LoaderCircle className="animate-spin" /> : <Send />}
                                Save and send
                            </Button>
                            <Button type="submit" variant="outline" disabled={processing}>
                                Save draft
                            </Button>
                        </div>
                        <p className="text-muted-foreground text-xs">Sending emails the client a link to view and pay the invoice.</p>
                    </aside>
                </form>
            </PageContainer>
        </AppLayout>
    );
}
