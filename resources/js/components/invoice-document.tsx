import { formatDate } from '@/lib/format';
import { formatMoneyExact } from '@/lib/invoice-math';
import { cn } from '@/lib/utils';
import { type InvoiceDetail } from '@/types';

const quantity = new Intl.NumberFormat('en-MY', { maximumFractionDigits: 2 });

/**
 * The invoice as a sheet of paper. Same object on screen and in print: what the client
 * sees is exactly what they would file.
 */
export function InvoiceDocument({ invoice, from, className }: { invoice: InvoiceDetail; from: string | null; className?: string }) {
    const stamp =
        invoice.status === 'paid'
            ? { label: 'Paid', date: invoice.paid_at, tone: 'border-approved text-approved' }
            : invoice.status === 'void'
              ? { label: 'Void', date: invoice.voided_at, tone: 'border-muted-foreground text-muted-foreground' }
              : null;

    return (
        <article
            className={cn(
                'invoice-paper relative mx-auto w-full max-w-[52rem] bg-white px-6 py-8 text-[#1a1d33] shadow-[0_1px_0_rgba(26,29,51,0.06),0_24px_48px_-24px_rgba(26,29,51,0.45)] sm:px-12 sm:py-12',
                className,
            )}
            aria-label={invoice.number ? `Invoice ${invoice.number}` : 'Draft invoice'}
        >
            <header className="flex flex-wrap items-start justify-between gap-6">
                <div>
                    <p className="text-lg font-semibold tracking-tight">{from}</p>
                </div>
                <div className="text-right">
                    <h1 className="text-3xl font-semibold tracking-tight">Invoice</h1>
                    <p className="tabular mt-1 text-sm text-[#5b5f77]">{invoice.number ?? 'Draft, numbered when sent'}</p>
                </div>
            </header>

            <dl className="mt-10 grid gap-6 text-sm sm:grid-cols-[1.4fr_1fr_1fr]">
                <div>
                    <dt className="text-[#5b5f77]">Billed to</dt>
                    <dd className="mt-1 font-medium">{invoice.project?.client}</dd>
                    {invoice.client_contact?.contact_name && <dd>{invoice.client_contact.contact_name}</dd>}
                    {invoice.client_contact?.contact_email && <dd className="text-[#5b5f77]">{invoice.client_contact.contact_email}</dd>}
                    <dd className="mt-1 text-[#5b5f77]">For {invoice.project?.name}</dd>
                </div>
                <div>
                    <dt className="text-[#5b5f77]">Issued</dt>
                    <dd className="tabular mt-1">{formatDate(invoice.issue_date)}</dd>
                </div>
                <div>
                    <dt className="text-[#5b5f77]">Due</dt>
                    <dd className={cn('tabular mt-1', invoice.status === 'overdue' && 'text-destructive font-medium')}>
                        {formatDate(invoice.due_date)}
                    </dd>
                </div>
            </dl>

            <table className="mt-10 w-full text-sm">
                <thead>
                    <tr className="border-b-2 border-[#1a1d33] text-left">
                        <th scope="col" className="py-2 pr-4 font-medium">
                            Description
                        </th>
                        <th scope="col" className="py-2 pr-4 text-right font-medium">
                            Qty
                        </th>
                        <th scope="col" className="hidden py-2 pr-4 text-right font-medium sm:table-cell">
                            Unit price
                        </th>
                        <th scope="col" className="py-2 text-right font-medium">
                            Amount
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {invoice.items.map((item, i) => (
                        <tr key={item.id ?? i} className="border-b border-[#e6e8ed] align-top">
                            <td className="py-3 pr-4">{item.description}</td>
                            <td className="tabular py-3 pr-4 text-right">{quantity.format(item.quantity)}</td>
                            <td className="tabular hidden py-3 pr-4 text-right sm:table-cell">{formatMoneyExact(item.unit_cents)}</td>
                            <td className="tabular py-3 text-right">{formatMoneyExact(item.amount_cents ?? 0)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="mt-6 flex flex-col-reverse items-end gap-6 sm:flex-row sm:items-start sm:justify-end">
                {stamp && (
                    <div
                        key={stamp.date ?? stamp.label}
                        aria-hidden="true"
                        className={cn('animate-stamp mt-2 ml-2 rotate-[-9deg] self-start rounded-md border-[3px] px-5 py-2 text-center', stamp.tone)}
                        style={{ animationDelay: '150ms' }}
                    >
                        <p className="text-2xl leading-none font-bold tracking-wide">{stamp.label}</p>
                        {stamp.date && (
                            <p className="tabular mt-1 text-[10px] font-medium">
                                {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(stamp.date))}
                            </p>
                        )}
                    </div>
                )}
                <div className="flex-1" />
                <dl className="tabular grid w-full max-w-72 grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-sm">
                    <dt className="text-[#5b5f77]">Subtotal</dt>
                    <dd className="text-right">{formatMoneyExact(invoice.subtotal_cents)}</dd>
                    {invoice.tax_rate_bp > 0 && (
                        <>
                            <dt className="text-[#5b5f77]">SST {invoice.tax_rate_bp / 100}%</dt>
                            <dd className="text-right">{formatMoneyExact(invoice.tax_cents)}</dd>
                        </>
                    )}
                    <div className="col-span-2 mt-2 flex items-baseline justify-between border-t-2 border-[#1a1d33] pt-2">
                        <dt className="font-semibold">Total</dt>
                        <dd className="text-base font-semibold">{formatMoneyExact(invoice.total_cents)}</dd>
                    </div>
                </dl>
            </div>

            {invoice.notes && (
                <section className="mt-10 border-t border-[#e6e8ed] pt-6 text-sm">
                    <h2 className="text-[#5b5f77]">Notes</h2>
                    <p className="mt-1 whitespace-pre-line">{invoice.notes}</p>
                </section>
            )}
        </article>
    );
}
