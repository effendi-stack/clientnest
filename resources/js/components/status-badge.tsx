import { cn } from '@/lib/utils';

// One place that decides how every status in the product looks.
// Red (markup) is never used here: it is reserved for feedback pins.
export type ProjectStatus = 'planning' | 'in_progress' | 'review' | 'done';
export type DeliverableStatus = 'pending' | 'approved' | 'changes_requested';
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'void';
export type Status = ProjectStatus | DeliverableStatus | InvoiceStatus;

type Tone = 'neutral' | 'ink' | 'approved' | 'changes' | 'danger';

const statuses: Record<Status, { label: string; tone: Tone }> = {
    planning: { label: 'Planning', tone: 'neutral' },
    in_progress: { label: 'In progress', tone: 'ink' },
    review: { label: 'In review', tone: 'changes' },
    done: { label: 'Done', tone: 'approved' },
    pending: { label: 'Waiting for review', tone: 'neutral' },
    approved: { label: 'Approved', tone: 'approved' },
    changes_requested: { label: 'Changes requested', tone: 'changes' },
    draft: { label: 'Draft', tone: 'neutral' },
    sent: { label: 'Sent', tone: 'ink' },
    paid: { label: 'Paid', tone: 'approved' },
    overdue: { label: 'Overdue', tone: 'danger' },
    void: { label: 'Void', tone: 'neutral' },
};

const tones: Record<Tone, string> = {
    neutral: 'bg-muted text-muted-foreground',
    ink: 'bg-primary/8 text-foreground dark:bg-primary/12',
    approved: 'bg-approved/12 text-approved',
    changes: 'bg-changes/14 text-changes',
    danger: 'bg-destructive/12 text-destructive',
};

const dots: Record<Tone, string> = {
    neutral: 'bg-muted-foreground/60',
    ink: 'bg-foreground',
    approved: 'bg-approved',
    changes: 'bg-changes',
    danger: 'bg-destructive',
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
    const { label, tone } = statuses[status];

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                tones[tone],
                className,
            )}
        >
            <span aria-hidden="true" className={cn('size-1.5 rounded-full', dots[tone])} />
            {label}
        </span>
    );
}

export const statusLabel = (status: Status) => statuses[status].label;
