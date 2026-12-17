import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { PageContainer, PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { dueLabel, formatDate } from '@/lib/format';
import { formatMoneyExact } from '@/lib/invoice-math';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type InvoiceSummary } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, ReceiptText } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Invoices', href: '/invoices' }];

interface Props {
    invoices: InvoiceSummary[];
    stats: { outstanding: number; overdue: number; overdue_count: number; paid_30d: number };
    can: { create: boolean };
}

const columns: ColumnDef<InvoiceSummary, unknown>[] = [
    {
        id: 'number',
        accessorFn: (i) => i.number ?? 'Draft',
        header: 'Invoice',
        cell: ({ row }) => (
            <Link href={route('invoices.show', row.original.id)} className="group block">
                <span className={cn('tabular font-medium group-hover:underline', !row.original.number && 'text-muted-foreground')}>
                    {row.original.number ?? 'Draft'}
                </span>
                <span className="text-muted-foreground block text-xs">
                    {[row.original.project?.client, row.original.project?.name].filter(Boolean).join(', ')}
                </span>
            </Link>
        ),
    },
    {
        id: 'client',
        accessorFn: (i) => `${i.project?.client ?? ''} ${i.project?.name ?? ''}`,
        header: 'Client',
        cell: ({ row }) => row.original.project?.client,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
        accessorKey: 'issue_date',
        header: 'Issued',
        cell: ({ row }) => <span className="tabular whitespace-nowrap">{formatDate(row.original.issue_date)}</span>,
    },
    {
        accessorKey: 'due_date',
        header: 'Due',
        cell: ({ row }) => {
            const open = row.original.status === 'sent' || row.original.status === 'overdue';
            const due = dueLabel(row.original.due_date, !open);
            return (
                <div className="tabular whitespace-nowrap">
                    <span>{formatDate(row.original.due_date)}</span>
                    {due && due.tone !== 'muted' && (
                        <span className={cn('block text-xs', due.tone === 'late' ? 'text-destructive' : 'text-changes')}>{due.text}</span>
                    )}
                </div>
            );
        },
    },
    {
        accessorKey: 'total_cents',
        header: 'Amount',
        meta: { align: 'right' },
        cell: ({ row }) => (
            <span className={cn('tabular', row.original.status === 'void' && 'text-muted-foreground line-through')}>
                {formatMoneyExact(row.original.total_cents)}
            </span>
        ),
    },
];

function Stat({ label, value, detail, tone }: { label: string; value: number; detail?: string; tone?: 'danger' | 'approved' }) {
    return (
        <div className="bg-card p-4">
            <p className="text-muted-foreground text-sm">{label}</p>
            <p
                className={cn(
                    'tabular mt-1 text-2xl font-semibold tracking-tight',
                    tone === 'danger' && value > 0 && 'text-destructive',
                    tone === 'approved' && value > 0 && 'text-approved',
                )}
            >
                {formatMoneyExact(value)}
            </p>
            {detail && <p className="text-muted-foreground text-xs">{detail}</p>}
        </div>
    );
}

export default function InvoicesIndex({ invoices, stats, can }: Props) {
    const createButton = can.create && (
        <Button asChild>
            <Link href={route('invoices.create')}>
                <Plus /> Create invoice
            </Link>
        </Button>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Invoices" />
            <PageContainer>
                <PageHeader
                    title="Invoices"
                    description={can.create ? 'Bill clients and see what’s been paid.' : 'Invoices from the studio for your projects.'}
                    actions={invoices.length > 0 && createButton}
                />

                {invoices.length > 0 && (
                    <div className="bg-border grid gap-px overflow-hidden rounded-lg border sm:grid-cols-3">
                        <Stat label={can.create ? 'Outstanding' : 'To pay'} value={stats.outstanding} />
                        <Stat
                            label="Overdue"
                            value={stats.overdue}
                            tone="danger"
                            detail={
                                stats.overdue_count > 0
                                    ? `${stats.overdue_count} invoice${stats.overdue_count === 1 ? '' : 's'} past due`
                                    : 'Nothing late'
                            }
                        />
                        <Stat label="Paid in the last 30 days" value={stats.paid_30d} tone="approved" />
                    </div>
                )}

                {invoices.length === 0 ? (
                    <div className="bg-card rounded-lg border border-dashed">
                        <EmptyState
                            icon={ReceiptText}
                            title={can.create ? 'No invoices yet' : 'No invoices yet'}
                            description={
                                can.create
                                    ? 'Create an invoice for a project, send it, and your client can pay by card from the link.'
                                    : 'When the studio sends you an invoice, it will show up here.'
                            }
                            action={createButton}
                        />
                    </div>
                ) : (
                    <DataTable
                        columns={can.create ? columns : columns.filter((c) => c.id !== 'client')}
                        data={invoices}
                        hiddenColumns={['client']}
                        searchPlaceholder="Search by number, client or project"
                        pageSize={10}
                    />
                )}
            </PageContainer>
        </AppLayout>
    );
}
