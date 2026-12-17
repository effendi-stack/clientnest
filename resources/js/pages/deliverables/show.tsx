import { ActivityFeed } from '@/components/activity-feed';
import { CommentThreads } from '@/components/comments/comment-threads';
import { PinComposer } from '@/components/comments/pin-composer';
import { PinMarker } from '@/components/comments/pin-marker';
import { FormField } from '@/components/form-field';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { UploadDesignDialog } from '@/components/upload-design-dialog';
import { useHotkeys } from '@/hooks/use-hotkeys';
import { useInitials } from '@/hooks/use-initials';
import { useLiveDeliverable } from '@/hooks/use-live-deliverable';
import AppLayout from '@/layouts/app-layout';
import { formatBytes, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type CommentThread, type DeliverableStatus, type DeliverableVersion, type FeedItem, type SharedData } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Check, Download, FileText, LoaderCircle, Maximize2, MessageSquarePlus, MessageSquareWarning, Minimize2, Upload } from 'lucide-react';
import { useEffect, useState, type FormEvent, type MouseEvent } from 'react';

interface Props {
    project: { id: number; name: string; client: string | null };
    deliverable: {
        id: number;
        title: string;
        description: string | null;
        status: DeliverableStatus;
        decision_note: string | null;
        decided_at: string | null;
        decider: { id: number; name: string } | null;
        versions: DeliverableVersion[];
    };
    history: FeedItem[];
    comments: CommentThread[];
    can: { upload: boolean; decide: boolean };
    maxUploadKb: number;
}

const dateTime = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

function ReviewPanel({ projectId, deliverable }: { projectId: number; deliverable: Props['deliverable'] }) {
    const [requesting, setRequesting] = useState(false);
    const { data, setData, post, processing, errors, transform, reset } = useForm({ decision: '', note: '' });

    const send = (decision: 'approved' | 'changes_requested') => {
        transform((d) => ({ ...d, decision }));
        post(route('projects.deliverables.decide', [projectId, deliverable.id]), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setRequesting(false);
            },
        });
    };

    const submitChanges = (e: FormEvent) => {
        e.preventDefault();
        send('changes_requested');
    };

    if (requesting) {
        return (
            <form onSubmit={submitChanges} noValidate className="space-y-3">
                <FormField label="What should change?" error={errors.note}>
                    {(field) => (
                        <Textarea
                            {...field}
                            autoFocus
                            value={data.note}
                            onChange={(e) => setData('note', e.target.value)}
                            placeholder="The logo feels small next to the headline. Could it be about 20% larger?"
                        />
                    )}
                </FormField>
                <div className="flex gap-2">
                    <Button type="submit" disabled={processing}>
                        {processing && <LoaderCircle className="animate-spin" />}
                        Send to the team
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setRequesting(false)} disabled={processing}>
                        Cancel
                    </Button>
                </div>
            </form>
        );
    }

    return (
        <div className="grid gap-2">
            <Button onClick={() => send('approved')} disabled={processing} className="bg-approved hover:bg-approved/90 text-approved-foreground">
                {processing ? <LoaderCircle className="animate-spin" /> : <Check />}
                Approve this version
            </Button>
            <Button variant="outline" onClick={() => setRequesting(true)} disabled={processing}>
                <MessageSquareWarning /> Request changes
            </Button>
        </div>
    );
}

export default function DeliverableShow({ project, deliverable, history, comments, can, maxUploadKb }: Props) {
    const versions = deliverable.versions;
    const latest = versions[versions.length - 1];
    const [selectedId, setSelectedId] = useState(latest?.id);
    const [actualSize, setActualSize] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [commenting, setCommenting] = useState(false);
    const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
    const [activeId, setActiveId] = useState<number | null>(null);
    const [showResolved, setShowResolved] = useState(false);

    const { auth } = usePage<SharedData>().props;
    const getInitials = useInitials();
    const { others } = useLiveDeliverable(deliverable.id, auth.user.id);

    // A new upload arrives as new props: jump to it.
    useEffect(() => setSelectedId(latest?.id), [latest?.id]);

    const index = Math.max(
        0,
        versions.findIndex((v) => v.id === selectedId),
    );
    const version = versions[index];
    const viewingLatest = version?.id === latest?.id;
    // Full web pages are much taller than the screen: show them at full width and scroll, like a browser.
    const tall = !!version?.width && !!version?.height && version.height / version.width > 1.1;
    const threads = comments.filter((c) => c.version_id === version?.id);
    const pins = threads.filter((t) => t.pin && (showResolved || !t.resolved_at));
    const openCount = threads.filter((t) => !t.resolved_at).length;
    const resolvedCount = threads.length - openCount;

    // Switching versions closes any half-written pin.
    useEffect(() => {
        setDraft(null);
        setCommenting(false);
    }, [version?.id]);

    const placePin = (event: MouseEvent<HTMLDivElement>) => {
        if (!commenting) {
            setActiveId(null);
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const clamp = (n: number) => Math.min(1, Math.max(0, n));
        setDraft({ x: clamp((event.clientX - rect.left) / rect.width), y: clamp((event.clientY - rect.top) / rect.height) });
        setCommenting(false);
    };

    useHotkeys({
        arrowleft: () => index > 0 && setSelectedId(versions[index - 1].id),
        arrowright: () => index < versions.length - 1 && setSelectedId(versions[index + 1].id),
        c: () => version?.is_image && setCommenting((on) => !on),
        escape: () => {
            setCommenting(false);
            setDraft(null);
        },
    });

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Projects', href: '/projects' },
                { title: project.name, href: `/projects/${project.id}` },
                { title: deliverable.title, href: `/projects/${project.id}/deliverables/${deliverable.id}` },
            ]}
        >
            <Head title={`${deliverable.title} v${version?.number ?? 1}`} />

            <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_340px]">
                {/* On large screens the design stays in view while the side panel scrolls. */}
                <div className="flex min-w-0 flex-col lg:sticky lg:top-2 lg:h-[calc(100svh-5rem)] lg:self-start">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
                        <div className="min-w-0">
                            <h1 className="truncate text-xl font-semibold tracking-tight">{deliverable.title}</h1>
                            <p className="text-muted-foreground truncate text-sm">
                                {project.name}
                                {project.client && `, ${project.client}`}
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            {others.length > 0 && (
                                <div className="mr-1 flex -space-x-1.5" aria-label={`Also viewing: ${others.map((o) => o.name).join(', ')}`}>
                                    {others.slice(0, 4).map((o) => (
                                        <Tooltip key={o.id}>
                                            <TooltipTrigger asChild>
                                                <span className="bg-primary text-primary-foreground ring-background relative flex size-7 items-center justify-center rounded-full text-[10px] font-semibold ring-2">
                                                    {getInitials(o.name)}
                                                    <span className="bg-approved ring-background absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2" />
                                                </span>
                                            </TooltipTrigger>
                                            <TooltipContent>{o.name} is viewing</TooltipContent>
                                        </Tooltip>
                                    ))}
                                </div>
                            )}
                            {version?.is_image && (
                                <Button
                                    variant={commenting ? 'default' : 'outline'}
                                    onClick={() => setCommenting((on) => !on)}
                                    aria-pressed={commenting}
                                    className={cn(commenting && 'bg-markup text-markup-foreground hover:bg-markup/90')}
                                >
                                    <MessageSquarePlus /> Comment <Kbd className={cn('ml-0.5', commenting && 'bg-white/20 text-white')}>C</Kbd>
                                </Button>
                            )}
                            <div role="tablist" aria-label="Versions" className="bg-muted flex rounded-md p-0.5">
                                {versions.map((v) => (
                                    <button
                                        key={v.id}
                                        role="tab"
                                        aria-selected={v.id === version?.id}
                                        onClick={() => setSelectedId(v.id)}
                                        className={cn(
                                            'tabular rounded px-2.5 py-1 text-sm transition-colors',
                                            v.id === version?.id
                                                ? 'bg-background font-medium shadow-sm'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        v{v.number}
                                    </button>
                                ))}
                            </div>
                            {version?.is_image && (
                                <Button
                                    variant="outline"
                                    size="icon"
                                    onClick={() => setActualSize((a) => !a)}
                                    aria-label={actualSize ? 'Fit to screen' : 'Show actual size'}
                                    title={actualSize ? 'Fit to screen' : 'Show actual size'}
                                >
                                    {actualSize ? <Minimize2 /> : <Maximize2 />}
                                </Button>
                            )}
                        </div>
                    </div>

                    <div
                        className={cn(
                            'relative flex min-h-[420px] flex-1 bg-[#e6e8ed] dark:bg-[#0f1122]',
                            actualSize
                                ? 'items-start justify-start overflow-auto'
                                : tall
                                  ? 'items-start justify-center overflow-y-auto p-4 sm:p-8'
                                  : 'items-center justify-center p-4 sm:p-8',
                        )}
                    >
                        {version?.is_image ? (
                            <div
                                className={cn(
                                    'relative',
                                    !actualSize && (tall ? 'w-full max-w-5xl' : 'max-h-full'),
                                    commenting && 'cursor-crosshair',
                                )}
                                onClick={placePin}
                            >
                                <img
                                    key={version.id}
                                    src={version.url}
                                    alt={`${deliverable.title}, version ${version.number}`}
                                    width={version.width ?? undefined}
                                    height={version.height ?? undefined}
                                    className={cn(
                                        'block bg-white shadow-[0_1px_0_rgba(26,29,51,0.06),0_24px_48px_-24px_rgba(26,29,51,0.45)]',
                                        actualSize ? 'max-w-none' : tall ? 'h-auto w-full' : 'h-auto max-h-[calc(100dvh-13rem)] w-auto max-w-full',
                                    )}
                                />
                                {pins.map((t) => (
                                    <PinMarker
                                        key={t.id}
                                        x={t.pin!.x}
                                        y={t.pin!.y}
                                        number={t.pin!.number}
                                        resolved={!!t.resolved_at}
                                        active={activeId === t.id}
                                        aria-label={`Comment ${t.pin!.number} by ${t.author?.name ?? 'former member'}`}
                                        onMouseEnter={() => setActiveId(t.id)}
                                        onMouseLeave={() => setActiveId(null)}
                                        onFocus={() => setActiveId(t.id)}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveId(t.id);
                                        }}
                                    />
                                ))}
                                {draft && (
                                    <>
                                        <PinMarker
                                            x={draft.x}
                                            y={draft.y}
                                            draft
                                            aria-label="New comment"
                                            tabIndex={-1}
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                        <PinComposer
                                            key={`${draft.x}-${draft.y}`}
                                            projectId={project.id}
                                            deliverableId={deliverable.id}
                                            versionId={version.id}
                                            x={draft.x}
                                            y={draft.y}
                                            onDone={() => setDraft(null)}
                                        />
                                    </>
                                )}
                                {deliverable.status === 'approved' && viewingLatest && (
                                    <div
                                        key={deliverable.decided_at}
                                        aria-hidden="true"
                                        className={cn(
                                            'animate-stamp border-approved text-approved bg-background/85 absolute right-4 rotate-[-9deg] rounded-md border-[3px] px-4 py-1.5 text-center backdrop-blur-sm',
                                            tall ? 'top-24' : 'bottom-4',
                                        )}
                                        style={{ animationDelay: '150ms' }}
                                    >
                                        <p className="text-lg leading-none font-bold tracking-wide">Approved</p>
                                        {deliverable.decided_at && (
                                            <p className="tabular mt-1 text-[10px] font-medium">
                                                {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
                                                    new Date(deliverable.decided_at),
                                                )}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : version ? (
                            <div className="bg-card flex flex-col items-center gap-3 rounded-lg border p-10 text-center">
                                <FileText className="text-muted-foreground size-10" aria-hidden="true" />
                                <p className="font-medium">{version.original_name}</p>
                                <Button asChild variant="outline">
                                    <a href={version.url} target="_blank" rel="noreferrer">
                                        Open PDF
                                    </a>
                                </Button>
                            </div>
                        ) : null}
                    </div>

                    <p className="text-muted-foreground hidden items-center gap-4 border-t px-6 py-2 text-xs lg:flex">
                        {commenting ? (
                            <span className="text-foreground">
                                Click anywhere on the design to pin a comment. <Kbd>Esc</Kbd> to cancel
                            </span>
                        ) : (
                            <>
                                {version?.is_image && (
                                    <span>
                                        <Kbd>C</Kbd> to comment
                                    </span>
                                )}
                                {versions.length > 1 && (
                                    <span>
                                        <Kbd>←</Kbd> <Kbd>→</Kbd> to compare versions
                                    </span>
                                )}
                            </>
                        )}
                    </p>
                </div>

                <aside className="space-y-6 border-t p-4 sm:p-6 lg:border-t-0 lg:border-l">
                    <section aria-labelledby="review-title" className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 id="review-title" className="text-sm font-medium">
                                Review
                            </h2>
                            <StatusBadge status={deliverable.status} />
                        </div>

                        {deliverable.status !== 'pending' && deliverable.decider && (
                            <div
                                className={cn(
                                    'rounded-md border-l-2 py-1 pl-3 text-sm',
                                    deliverable.status === 'approved' ? 'border-approved' : 'border-changes',
                                )}
                            >
                                <p>
                                    <span className="font-medium">{deliverable.decider.name}</span>{' '}
                                    {deliverable.status === 'approved' ? 'approved' : 'requested changes on'} v{latest?.number}
                                    {deliverable.decided_at && <span className="text-muted-foreground"> {timeAgo(deliverable.decided_at)}</span>}
                                </p>
                                {deliverable.decision_note && (
                                    <p className="text-muted-foreground mt-1 whitespace-pre-line">{deliverable.decision_note}</p>
                                )}
                            </div>
                        )}

                        {can.decide && deliverable.status === 'pending' && viewingLatest && (
                            <ReviewPanel projectId={project.id} deliverable={deliverable} />
                        )}
                        {can.decide && deliverable.status === 'pending' && !viewingLatest && (
                            <p className="text-muted-foreground text-sm">
                                You’re looking at an older version.{' '}
                                <button className="text-foreground underline underline-offset-4" onClick={() => setSelectedId(latest.id)}>
                                    Go to v{latest.number}
                                </button>{' '}
                                to review it.
                            </p>
                        )}
                        {!can.decide && deliverable.status === 'pending' && (
                            <p className="text-muted-foreground text-sm">Waiting for the client to review v{latest?.number}.</p>
                        )}

                        {can.upload && (
                            <Button
                                variant={deliverable.status === 'changes_requested' ? 'default' : 'outline'}
                                className="w-full"
                                onClick={() => setUploading(true)}
                            >
                                <Upload /> Upload version {(latest?.number ?? 0) + 1}
                            </Button>
                        )}
                    </section>

                    <section aria-labelledby="comments-title" className="space-y-3 border-t pt-6">
                        <div className="flex items-center justify-between gap-2">
                            <h2 id="comments-title" className="text-sm font-medium">
                                Comments on v{version?.number}{' '}
                                {openCount > 0 && <span className="text-muted-foreground tabular font-normal">{openCount} open</span>}
                            </h2>
                            {resolvedCount > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setShowResolved((s) => !s)}
                                    className="text-muted-foreground hover:text-foreground text-xs underline-offset-4 hover:underline"
                                >
                                    {showResolved ? 'Hide resolved' : `Show ${resolvedCount} resolved`}
                                </button>
                            )}
                        </div>
                        <CommentThreads
                            projectId={project.id}
                            deliverableId={deliverable.id}
                            threads={threads}
                            activeId={activeId}
                            onActivate={setActiveId}
                            showResolved={showResolved}
                            canComment={!!version?.is_image}
                        />
                    </section>

                    {version && (
                        <section aria-labelledby="version-title" className="space-y-2 border-t pt-6">
                            <h2 id="version-title" className="text-sm font-medium">
                                Version {version.number}
                            </h2>
                            {version.note && <p className="text-sm whitespace-pre-line">{version.note}</p>}
                            <dl className="text-muted-foreground grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                                <dt>Uploaded</dt>
                                <dd className="text-foreground">
                                    {version.uploader?.name}, {dateTime.format(new Date(version.created_at))}
                                </dd>
                                <dt>File</dt>
                                <dd className="text-foreground tabular truncate">
                                    {formatBytes(version.size_bytes)}
                                    {version.width && version.height && `, ${version.width} × ${version.height}`}
                                </dd>
                            </dl>
                            <Button asChild variant="ghost" size="sm" className="-ml-3">
                                <a href={version.download_url}>
                                    <Download /> Download original
                                </a>
                            </Button>
                        </section>
                    )}

                    {deliverable.description && (
                        <section aria-labelledby="notes-title" className="space-y-2 border-t pt-6">
                            <h2 id="notes-title" className="text-sm font-medium">
                                Notes from the team
                            </h2>
                            <p className="text-sm whitespace-pre-line">{deliverable.description}</p>
                        </section>
                    )}

                    <section aria-labelledby="history-title" className="space-y-3 border-t pt-6">
                        <h2 id="history-title" className="text-sm font-medium">
                            History
                        </h2>
                        <ActivityFeed items={history} />
                    </section>
                </aside>
            </div>

            {can.upload && latest && (
                <UploadDesignDialog
                    mode="version"
                    open={uploading}
                    onOpenChange={setUploading}
                    projectId={project.id}
                    deliverableId={deliverable.id}
                    title={deliverable.title}
                    nextVersion={latest.number + 1}
                    maxUploadKb={maxUploadKb}
                />
            )}
        </AppLayout>
    );
}
