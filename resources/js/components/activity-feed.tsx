import { statusLabel, type ProjectStatus } from '@/components/status-badge';
import { timeAgo } from '@/lib/format';
import { formatMoneyExact } from '@/lib/invoice-math';
import { cn } from '@/lib/utils';
import { type FeedItem } from '@/types';
import { Link } from '@inertiajs/react';
import { Check, FilePlus2, FolderPlus, MessageSquare, MessageSquareWarning, ReceiptText, RefreshCw, UserPlus, type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

const icons: Record<string, { icon: LucideIcon; tone: string }> = {
    'project.created': { icon: FolderPlus, tone: 'text-muted-foreground' },
    'project.status_changed': { icon: RefreshCw, tone: 'text-muted-foreground' },
    'deliverable.uploaded': { icon: FilePlus2, tone: 'text-foreground' },
    'version.uploaded': { icon: FilePlus2, tone: 'text-foreground' },
    'deliverable.approved': { icon: Check, tone: 'text-approved' },
    'deliverable.changes_requested': { icon: MessageSquareWarning, tone: 'text-changes' },
    'member.added': { icon: UserPlus, tone: 'text-muted-foreground' },
    'member.joined': { icon: UserPlus, tone: 'text-approved' },
    'comment.added': { icon: MessageSquare, tone: 'text-markup' },
    'invoice.sent': { icon: ReceiptText, tone: 'text-foreground' },
    'invoice.paid': { icon: Check, tone: 'text-approved' },
    'invoice.voided': { icon: ReceiptText, tone: 'text-muted-foreground' },
};

function describe(item: FeedItem, showProject: boolean): ReactNode {
    const who = <span className="font-medium">{item.user?.name ?? 'Someone'}</span>;
    const m = item.meta;
    const design = (
        <span className="font-medium">
            {m.title} v{m.version}
        </span>
    );
    const on = showProject && m.project ? <> on {m.project}</> : null;

    switch (item.action) {
        case 'project.created':
            return (
                <>
                    {who} created {showProject ? <span className="font-medium">{m.project}</span> : 'the project'}
                </>
            );
        case 'project.status_changed':
            return (
                <>
                    {who} moved {showProject ? <span className="font-medium">{m.project}</span> : 'the project'} to{' '}
                    {statusLabel(m.to as ProjectStatus)}
                </>
            );
        case 'deliverable.uploaded':
            return (
                <>
                    {who} uploaded <span className="font-medium">{m.title}</span>
                    {on}
                </>
            );
        case 'version.uploaded':
            return (
                <>
                    {who} uploaded {design}
                    {on}
                </>
            );
        case 'deliverable.approved':
            return (
                <>
                    {who} approved {design}
                    {on}
                </>
            );
        case 'deliverable.changes_requested':
            return (
                <>
                    {who} requested changes on {design}
                    {on}
                </>
            );
        case 'comment.added':
            return (
                <>
                    {who} {m.pin ? 'pinned a comment' : 'commented'} on {design}
                    {on}
                </>
            );
        case 'invoice.sent':
        case 'invoice.paid':
        case 'invoice.voided': {
            const verb = { 'invoice.sent': 'sent', 'invoice.paid': 'paid', 'invoice.voided': 'voided' }[item.action];
            const invoice = (
                <span className="font-medium">
                    {m.number} ({formatMoneyExact(Number(m.total ?? 0))})
                </span>
            );
            // A card payment arrives from Stripe with no signed-in user.
            if (item.action === 'invoice.paid' && !item.user)
                return (
                    <>
                        {invoice} was paid by card{on}
                    </>
                );
            return (
                <>
                    {who} {verb} {invoice}
                    {item.action === 'invoice.paid' && m.via === 'bank_transfer' && ' by bank transfer'}
                    {on}
                </>
            );
        }
        case 'member.joined':
            return (
                <>
                    {who} accepted the invitation and joined {showProject ? m.project : 'the project'}
                </>
            );
        case 'member.added':
            return (
                <>
                    {who} added {m.name} to {showProject ? m.project : 'the project'}
                </>
            );
        default:
            return <>{who} updated the project</>;
    }
}

function href(item: FeedItem) {
    if (!item.project_id) return null;
    if (item.action.startsWith('invoice.')) return item.subject_id ? route('invoices.show', item.subject_id) : null;
    if (item.action.startsWith('deliverable.') || item.action === 'version.uploaded' || item.action === 'comment.added') {
        return route('projects.deliverables.show', [item.project_id, item.subject_id]);
    }
    return route('projects.show', item.project_id);
}

export function ActivityFeed({ items, showProject = false, className }: { items: FeedItem[]; showProject?: boolean; className?: string }) {
    if (items.length === 0) {
        return <p className={cn('text-muted-foreground text-sm', className)}>Nothing has happened here yet.</p>;
    }

    return (
        <ol className={cn('space-y-4', className)}>
            {items.map((item) => {
                const { icon: Icon, tone } = icons[item.action] ?? icons['project.status_changed'];
                const link = href(item);
                const body = (
                    <>
                        <p className="text-sm leading-snug">{describe(item, showProject)}</p>
                        {item.action === 'deliverable.changes_requested' && item.meta.note && (
                            <p className="text-muted-foreground border-changes/40 mt-1 line-clamp-2 border-l-2 pl-2 text-sm">{item.meta.note}</p>
                        )}
                        {item.action === 'comment.added' && item.meta.excerpt && (
                            <p className="text-muted-foreground border-markup/40 mt-1 line-clamp-2 border-l-2 pl-2 text-sm">{item.meta.excerpt}</p>
                        )}
                        <time dateTime={item.created_at} className="text-muted-foreground text-xs">
                            {timeAgo(item.created_at)}
                        </time>
                    </>
                );

                return (
                    <li key={item.id} className="flex gap-3">
                        <span className="bg-muted mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full">
                            <Icon className={cn('size-3.5', tone)} aria-hidden="true" />
                        </span>
                        {link ? (
                            <Link href={link} className="min-w-0 flex-1 rounded-sm hover:[&_p:first-child]:underline">
                                {body}
                            </Link>
                        ) : (
                            <div className="min-w-0 flex-1">{body}</div>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
