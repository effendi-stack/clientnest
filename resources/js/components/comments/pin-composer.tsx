import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Textarea } from '@/components/ui/textarea';
import { modKeyLabel } from '@/hooks/use-hotkeys';
import { cn } from '@/lib/utils';
import { useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { type FormEvent } from 'react';

interface PinComposerProps {
    projectId: number;
    deliverableId: number;
    versionId: number;
    x: number;
    y: number;
    onDone: () => void;
}

/** The small card that opens beside a new pin, to write what should change there. */
export function PinComposer({ projectId, deliverableId, versionId, x, y, onDone }: PinComposerProps) {
    const { data, setData, post, processing, errors } = useForm({ body: '', version_id: versionId, pin_x: x, pin_y: y });

    const submit = (e?: FormEvent) => {
        e?.preventDefault();
        if (!data.body.trim() || processing) return;
        post(route('projects.deliverables.comments.store', [projectId, deliverableId]), {
            preserveScroll: true,
            preserveState: true,
            onSuccess: onDone,
        });
    };

    // Open towards whichever side has more room.
    const openLeft = x > 0.6;
    const openUp = y > 0.65;

    return (
        <form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
            className={cn(
                'bg-popover text-popover-foreground absolute z-30 w-72 rounded-lg border p-3 shadow-xl',
                openLeft ? '-translate-x-[calc(100%+0.75rem)]' : 'translate-x-6',
                openUp ? '-translate-y-full' : '-translate-y-7',
            )}
        >
            <label htmlFor="pin-comment" className="sr-only">
                Comment
            </label>
            <Textarea
                id="pin-comment"
                autoFocus
                value={data.body}
                onChange={(e) => setData('body', e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
                    if (e.key === 'Escape') {
                        e.stopPropagation();
                        onDone();
                    }
                }}
                placeholder="What should change here?"
                className="min-h-20 resize-none"
                aria-invalid={errors.body ? true : undefined}
            />
            {(errors.body || errors.pin_x) && <p className="text-destructive mt-1.5 text-xs">{errors.body ?? errors.pin_x}</p>}
            <div className="mt-2 flex items-center gap-2">
                <span className="text-muted-foreground flex items-center gap-1 text-xs">
                    <Kbd>{modKeyLabel}</Kbd>
                    <Kbd>↵</Kbd>
                </span>
                <div className="ml-auto flex gap-1.5">
                    <Button type="button" size="sm" variant="ghost" onClick={onDone} disabled={processing}>
                        Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={processing || !data.body.trim()}>
                        {processing && <LoaderCircle className="animate-spin" />}
                        Pin comment
                    </Button>
                </div>
            </div>
        </form>
    );
}
