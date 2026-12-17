import { type Viewer } from '@/types';
import { router } from '@inertiajs/react';
import { useConnectionStatus, useEchoPresence } from '@laravel/echo-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

type Change = 'comment.added' | 'comment.replied' | 'comment.resolved' | 'comment.reopened' | 'comment.deleted' | 'version' | 'decision';

interface ChangedPayload {
    what: Change;
    by: { id: number | null; name: string | null };
}

const messages: Record<Change, string> = {
    'comment.added': 'added a comment',
    'comment.replied': 'replied to a comment',
    'comment.resolved': 'resolved a comment',
    'comment.reopened': 'reopened a comment',
    'comment.deleted': 'deleted a comment',
    version: 'uploaded a new version',
    decision: 'reviewed this design',
};

/**
 * Keeps a design page live: joins its presence channel to show who is looking at it,
 * and reloads just the changed props when someone else comments, uploads or decides.
 */
export function useLiveDeliverable(deliverableId: number, currentUserId: number) {
    const [viewers, setViewers] = useState<Viewer[]>([]);
    const status = useConnectionStatus();

    const { channel } = useEchoPresence<ChangedPayload>(
        `deliverables.${deliverableId}`,
        '.deliverable.changed',
        (payload) => {
            router.reload({ only: ['deliverable', 'comments', 'history'] });
            if (payload.by.id !== currentUserId && payload.by.name) {
                toast(`${payload.by.name} ${messages[payload.what] ?? 'made a change'}.`);
            }
        },
        [deliverableId, currentUserId],
    );

    useEffect(() => {
        const presence = channel();
        if (!presence) return;

        presence
            .here((users: Viewer[]) => setViewers(users))
            .joining((user: Viewer) => setViewers((list) => (list.some((u) => u.id === user.id) ? list : [...list, user])))
            .leaving((user: Viewer) => setViewers((list) => list.filter((u) => u.id !== user.id)));
    }, [channel]);

    return {
        // Everyone else here right now (the same person in two tabs counts once).
        others: viewers.filter((v) => v.id !== currentUserId),
        connected: status === 'connected',
    };
}
