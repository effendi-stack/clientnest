import { ActivityFeed } from '@/components/activity-feed';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { InvoiceDocument } from '@/components/invoice-document';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { dueLabel } from '@/lib/format';
import { formatMoneyExact } from '@/lib/invoice-math';
import { cn } from '@/lib/utils';
import { type FeedItem, type InvoiceDetail } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Banknote, CreditCard, LoaderCircle, Lock, Pencil, Printer, Send, Trash2, XCircle } from 'lucide-react';
import { useState } from 'react';

interface Props {
    invoice: InvoiceDetail;
    from: { name: string | null };
    history: FeedItem[];
    can: { update: boolean; settle: boolean; pay: boolean; delete: boolean };
    cardPayments: boolean;
}

type Confirming = 'send' | 'mark-paid' | 'void' | 'delete' | null;

export default function InvoiceShow({ invoice, from, history, can, cardPayments }: Props) {
    const [confirming, setConfirming] = useState<Confirming>(null);
    const [processing, setProcessing] = useState<Confirming | 'pay'>(null);
    const title = invoice.number ?? 'Draft invoice';
    const due = dueLabel(invoice.due_date, invoice.status === 'paid' || invoice.status === 'void' || invoice.status === 'draft');
    const amount = formatMoneyExact(invoice.total_cents);

    const act = (action: Exclude<Confirming, null>) => {
        const options = {
            preserveScroll: true,
            onStart: () => setProcessing(action),
            onFinish: () => {
                setProcessing(null);
                setConfirming(null);
            },
        };
        if (action === 'delete') router.delete(route('invoices.destroy', invoice.id), options);
        else router.post(route(`invoices.${action}`, invoice.id), {}, options);
    };

    const pay = () =>
        router.post(route('invoices.checkout', invoice.id), {}, { onStart: () => setProcessing('pay'), onFinish: () => setProcessing(null) });

    const dialogs: Record<Exclude<Confirming, null>, { title: string; description: string; confirmLabel: string; destructive?: boolean }> = {
        send: {
            title: 'Send this invoice?',
            description: `It gets the next invoice number and ${invoice.project?.client ?? 'the client'} is emailed a link to pay ${amount}. You can’t edit it after this.`,
            confirmLabel: 'Send invoice',
        },
        'mark-paid': {
            title: `Mark ${title} as paid?`,
            description: `Use this when ${amount} arrived another way, such as a bank transfer. The client won’t be able to pay it by card afterwards.`,
            confirmLabel: 'Mark as paid',
        },
        void: {
            title: `Void ${title}?`,
            description: 'The client can no longer pay it. It stays in your records, and its number isn’t reused.',
            confirmLabel: 'Void invoice',
            destructive: true,
        },
        delete: { title: 'Delete this draft?', description: 'This can’t be undone.', confirmLabel: 'Delete draft', destructive: true },
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Invoices', href: '/invoices' },
                { title, href: `/invoices/${invoice.id}` },
            ]}
        >
            <Head title={title} />

            <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="bg-[#e6e8ed] px-4 py-6 sm:px-8 sm:py-10 dark:bg-[#0f1122]">
                    <InvoiceDocument invoice={invoice} from={from.name} />
                </div>

                <aside className="space-y-6 border-t p-4 sm:p-6 lg:border-t-0 lg:border-l">
                    <section aria-labelledby="status-title" className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 id="status-title" className="text-sm font-medium">
                                {title}
                            </h2>
                            <StatusBadge status={invoice.status} />
                        </div>
                        <p className="tabular text-2xl font-semibold tracking-tight">{amount}</p>
                        {due && <p className={cn('text-sm', due.tone === 'late' ? 'text-destructive' : 'text-muted-foreground')}>{due.text}</p>}
                        {invoice.status === 'paid' && invoice.paid_at && (
                            <p className="text-muted-foreground text-sm">
                                Paid {invoice.paid_via === 'card' ? 'by card' : 'by bank transfer'}
                                {invoice.payer && invoice.paid_via === 'card' && ` by ${invoice.payer.name}`}.
                            </p>
                        )}

                        {can.pay && cardPayments && (
                            <div className="space-y-2 pt-1">
                                <Button className="w-full" size="lg" onClick={pay} disabled={processing === 'pay'}>
                                    {processing === 'pay' ? <LoaderCircle className="animate-spin" /> : <CreditCard />}
                                    Pay {amount}
                                </Button>
                                <p className="text-muted-foreground flex items-center justify-center gap-1.5 text-xs">
                                    <Lock className="size-3" aria-hidden="true" /> Secure checkout by Stripe
                                </p>
                            </div>
                        )}
                        {can.pay && !cardPayments && (
                            <p className="text-muted-foreground rounded-md border border-dashed p-3 text-sm">
                                Card payments aren’t switched on yet. Please pay by bank transfer using the invoice number as the reference.
                            </p>
                        )}

                        <div className="grid gap-2">
                            {can.update && (
                                <>
                                    <Button onClick={() => setConfirming('send')}>
                                        <Send /> Send to client
                                    </Button>
                                    <Button variant="outline" asChild>
                                        <Link href={route('invoices.edit', invoice.id)}>
                                            <Pencil /> Edit draft
                                        </Link>
                                    </Button>
                                </>
                            )}
                            {can.settle && (
                                <Button variant="outline" onClick={() => setConfirming('mark-paid')}>
                                    <Banknote /> Mark as paid
                                </Button>
                            )}
                            {invoice.status !== 'draft' && (
                                <Button variant="ghost" onClick={() => window.print()}>
                                    <Printer /> Print or save as PDF
                                </Button>
                            )}
                            {can.settle && (
                                <Button
                                    variant="ghost"
                                    className="text-muted-foreground hover:text-destructive"
                                    onClick={() => setConfirming('void')}
                                >
                                    <XCircle /> Void invoice
                                </Button>
                            )}
                            {can.delete && (
                                <Button
                                    variant="ghost"
                                    className="text-muted-foreground hover:text-destructive"
                                    onClick={() => setConfirming('delete')}
                                >
                                    <Trash2 /> Delete draft
                                </Button>
                            )}
                        </div>
                    </section>

                    <section aria-labelledby="history-title" className="space-y-3 border-t pt-6">
                        <h2 id="history-title" className="text-sm font-medium">
                            History
                        </h2>
                        <ActivityFeed items={history} />
                    </section>
                </aside>
            </div>

            {confirming && (
                <ConfirmDialog
                    open
                    onOpenChange={(open) => !open && setConfirming(null)}
                    {...dialogs[confirming]}
                    processing={processing === confirming}
                    onConfirm={() => act(confirming)}
                />
            )}
        </AppLayout>
    );
}
