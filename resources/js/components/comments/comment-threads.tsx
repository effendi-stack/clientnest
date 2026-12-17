import { ConfirmDialog } from '@/components/confirm-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useInitials } from '@/hooks/use-initials';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type CommentThread } from '@/types';
import { router, useForm } from '@inertiajs/react';
import { Check, MessageSquarePlus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

interface CommentThreadsProps {
    projectId: number;
    deliverableId: number;
    threads: CommentThread[];
    activeId: number | null;
    onActivate: (id: number | null) => void;
    showResolved: boolean;
    canComment: boolean;
}

function ReplyForm({
    projectId,
    deliverableId,
    thread,
    onDone,
}: {
    projectId: number;
    deliverableId: number;
    thread: CommentThread;
    onDone: () => void;
}) {
    const { data, setData, post, processing } = useForm({ body: '', version_id: thread.version_id, parent_id: thread.id });

    const submit = (e?: FormEvent) => {
        e?.preventDefault();
        if (!data.body.trim() || processing) return;
        post(route('projects.deliverables.comments.store', [projectId, deliverableId]), {
            preserveScroll: true,
            preserveState: true,
            onSuccess: onDone,
        });
    };

    return (
        <form onSubmit={submit} className="mt-2 space-y-2">
            <label htmlFor={`reply-${thread.id}`} className="sr-only">
                Reply to {thread.author?.name}
            </label>
            <Textarea
                id={`reply-${thread.id}`}
                autoFocus
                value={data.body}
                onChange={(e) => setData('body', e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
                    if (e.key === 'Escape') onDone();
                }}
                placeholder="Reply…"
                className="min-h-16 resize-none text-sm"
            />
            <div className="flex gap-1.5">
                <Button size="sm" type="submit" disabled={processing || !data.body.trim()}>
                    Reply
                </Button>
                <Button size="sm" type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
            </div>
        </form>
    );
}

function PinBadge({ number, resolved }: { number: number; resolved: boolean }) {
    return (
        <span
            className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full rounded-bl-none text-[10px] font-semibold tabular-nums',
                resolved ? 'bg-muted-foreground text-white' : 'bg-markup text-markup-foreground',
            )}
        >
            <span className="sr-only">Pin </span>
            {number}
        </span>
    );
}

/** The comments list beside the design. Hovering a thread lights up its pin, and the other way round. */
export function CommentThreads({ projectId, deliverableId, threads, activeId, onActivate, showResolved, canComment }: CommentThreadsProps) {
    const getInitials = useInitials();
    const [replyingTo, setReplyingTo] = useState<number | null>(null);
    const [deleting, setDeleting] = useState<CommentThread | null>(null);
    const [processing, setProcessing] = useState(false);
    const refs = useRef(new Map<number, HTMLLIElement>());
    const visible = threads.filter((t) => showResolved || !t.resolved_at);

    useEffect(() => {
        if (activeId) refs.current.get(activeId)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, [activeId]);

    const options = { preserveScroll: true, preserveState: true };
    const toggleResolved = (t: CommentThread) =>
        router.patch(route('projects.deliverables.comments.resolve', [projectId, deliverableId, t.id]), {}, options);
    const remove = (t: CommentThread) =>
        router.delete(route('projects.deliverables.comments.destroy', [projectId, deliverableId, t.id]), {
            ...options,
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                setDeleting(null);
            },
        });

    if (visible.length === 0) {
        return (
            <div className="text-muted-foreground flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center text-sm">
                <MessageSquarePlus className="size-5" aria-hidden="true" />
                <p>{threads.length > 0 ? 'Every comment on this version is resolved.' : 'No comments on this version yet.'}</p>
                {canComment && (
                    <p className="text-xs">
                        Press <kbd className="text-foreground font-semibold">C</kbd>, then click the design to pin one.
                    </p>
                )}
            </div>
        );
    }

    return (
        <>
            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
                title={deleting?.pin ? `Delete comment ${deleting.pin.number}?` : 'Delete this comment?'}
                description={
                    deleting && deleting.replies.length > 0
                        ? `Its ${deleting.replies.length === 1 ? 'reply' : `${deleting.replies.length} replies`} will be deleted too. This can't be undone.`
                        : "This can't be undone."
                }
                confirmLabel="Delete comment"
                destructive
                processing={processing}
                onConfirm={() => deleting && remove(deleting)}
            />
            <ol className="space-y-2" aria-label="Comments">
                {visible.map((t) => (
                    <li
                        key={t.id}
                        ref={(el) => {
                            if (el) refs.current.set(t.id, el);
                            else refs.current.delete(t.id);
                        }}
                        onMouseEnter={() => onActivate(t.id)}
                        onMouseLeave={() => onActivate(null)}
                        className={cn(
                            'rounded-lg border p-3 transition-colors',
                            activeId === t.id && !t.resolved_at ? 'border-markup/40 bg-markup/[0.04]' : 'bg-card',
                            t.resolved_at && 'opacity-75',
                        )}
                    >
                        <div className="flex items-start gap-2.5">
                            {t.pin ? (
                                <PinBadge number={t.pin.number} resolved={!!t.resolved_at} />
                            ) : (
                                <Avatar className="mt-0.5 size-5">
                                    <AvatarFallback className="text-[9px]">{getInitials(t.author?.name ?? '?')}</AvatarFallback>
                                </Avatar>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="text-sm">
                                    <span className="font-medium">{t.author?.name ?? 'Former member'}</span>{' '}
                                    <time dateTime={t.created_at} className="text-muted-foreground text-xs">
                                        {timeAgo(t.created_at)}
                                    </time>
                                </p>
                                <p className="mt-0.5 text-sm break-words whitespace-pre-line">{t.body}</p>

                                {t.replies.length > 0 && (
                                    <ol className="mt-2.5 space-y-2 border-l-2 pl-3">
                                        {t.replies.map((r) => (
                                            <li key={r.id} className="text-sm">
                                                <span className="font-medium">{r.author?.name ?? 'Former member'}</span>{' '}
                                                <time dateTime={r.created_at} className="text-muted-foreground text-xs">
                                                    {timeAgo(r.created_at)}
                                                </time>
                                                <p className="break-words whitespace-pre-line">{r.body}</p>
                                            </li>
                                        ))}
                                    </ol>
                                )}

                                {t.resolved_at && t.resolver && (
                                    <p className="text-approved mt-2 flex items-center gap-1 text-xs font-medium">
                                        <Check className="size-3" aria-hidden="true" /> Resolved by {t.resolver.name}
                                    </p>
                                )}

                                {replyingTo === t.id ? (
                                    <ReplyForm projectId={projectId} deliverableId={deliverableId} thread={t} onDone={() => setReplyingTo(null)} />
                                ) : (
                                    <div className="mt-1 -ml-2 flex flex-wrap items-center gap-0.5">
                                        {!t.resolved_at && canComment && (
                                            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setReplyingTo(t.id)}>
                                                Reply
                                            </Button>
                                        )}
                                        {t.can.resolve && (
                                            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => toggleResolved(t)}>
                                                {t.resolved_at ? <RotateCcw className="size-3" /> : <Check className="size-3" />}
                                                {t.resolved_at ? 'Reopen' : 'Resolve'}
                                            </Button>
                                        )}
                                        {t.can.delete && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-muted-foreground hover:text-destructive ml-auto h-7 px-2"
                                                onClick={() => setDeleting(t)}
                                                aria-label={`Delete comment by ${t.author?.name ?? 'former member'}`}
                                            >
                                                <Trash2 className="size-3" />
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </li>
                ))}
            </ol>
        </>
    );
}
