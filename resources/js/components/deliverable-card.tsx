import { StatusBadge } from '@/components/status-badge';
import { timeAgo } from '@/lib/format';
import { type DeliverableSummary } from '@/types';
import { Link } from '@inertiajs/react';
import { FileText } from 'lucide-react';

export function DeliverableCard({ projectId, deliverable }: { projectId: number; deliverable: DeliverableSummary }) {
    const latest = deliverable.latest;

    return (
        <Link
            href={route('projects.deliverables.show', [projectId, deliverable.id])}
            className="group bg-card focus-visible:ring-ring block overflow-hidden rounded-lg border focus-visible:ring-2 focus-visible:outline-none"
        >
            <div className="bg-muted relative aspect-[4/3] overflow-hidden border-b">
                {latest?.is_image ? (
                    <img
                        src={latest.thumb_url ?? latest.url}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                ) : (
                    <div className="flex size-full items-center justify-center">
                        <FileText className="text-muted-foreground size-8" aria-hidden="true" />
                    </div>
                )}
                <span className="bg-background/90 tabular absolute top-2 right-2 rounded px-1.5 py-0.5 text-xs font-medium backdrop-blur">
                    v{latest?.number ?? 1}
                </span>
            </div>
            <div className="space-y-2 p-3">
                <p className="truncate font-medium group-hover:underline">{deliverable.title}</p>
                <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={deliverable.status} />
                    <span className="text-muted-foreground text-xs">{timeAgo(deliverable.updated_at)}</span>
                </div>
            </div>
        </Link>
    );
}
