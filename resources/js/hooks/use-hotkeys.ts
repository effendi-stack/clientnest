import { useEffect, useRef } from 'react';

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const modKeyLabel = isMac ? '⌘' : 'Ctrl';

function isTyping(target: EventTarget | null) {
    const el = target as HTMLElement | null;
    if (!el) return false;
    return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

/**
 * Keyboard shortcuts. Keys are matched case-insensitively.
 * - "mod+k": ⌘K on Mac, Ctrl+K elsewhere (also works while typing)
 * - "?": a single key (ignored while typing)
 * - "g d": press g, then d within a second (ignored while typing)
 */
export function useHotkeys(bindings: Record<string, (event: KeyboardEvent) => void>) {
    const bindingsRef = useRef(bindings);
    bindingsRef.current = bindings;

    useEffect(() => {
        let pending: string | null = null;
        let pendingTimer: ReturnType<typeof setTimeout> | undefined;

        const onKeyDown = (event: KeyboardEvent) => {
            const key = event.key.toLowerCase();
            const mod = isMac ? event.metaKey : event.ctrlKey;

            for (const [combo, handler] of Object.entries(bindingsRef.current)) {
                const parts = combo.toLowerCase().split(' ');

                if (combo.startsWith('mod+')) {
                    if (mod && key === combo.slice(4)) {
                        event.preventDefault();
                        handler(event);
                        return;
                    }
                    continue;
                }

                if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) continue;

                if (parts.length === 2 && pending === parts[0] && key === parts[1]) {
                    event.preventDefault();
                    pending = null;
                    handler(event);
                    return;
                }

                if (parts.length === 1 && key === parts[0]) {
                    event.preventDefault();
                    handler(event);
                    return;
                }
            }

            if (!isTyping(event.target) && Object.keys(bindingsRef.current).some((c) => c.toLowerCase().startsWith(`${key} `))) {
                pending = key;
                clearTimeout(pendingTimer);
                pendingTimer = setTimeout(() => (pending = null), 1000);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            clearTimeout(pendingTimer);
        };
    }, []);
}
