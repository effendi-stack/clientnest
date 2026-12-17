import { useEffect, useRef } from 'react';

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const modKeyLabel = isMac ? '⌘' : 'Ctrl';

function isTyping(target: EventTarget | null) {
    const el = target as HTMLElement | null;
    if (!el) return false;
    return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

// Shared by every useHotkeys instance, so "g then c" in one place never also fires a
// plain "c" registered somewhere else on the page.
const sequence = { prefix: null as string | null, timer: undefined as ReturnType<typeof setTimeout> | undefined, at: 0, secondAt: -1 };
const PREFIXES = new Set<string>();

function startSequence(key: string, at: number) {
    sequence.prefix = key;
    sequence.at = at;
    clearTimeout(sequence.timer);
    sequence.timer = setTimeout(() => (sequence.prefix = null), 1000);
}

/**
 * Keyboard shortcuts. Keys are matched case-insensitively.
 * - "mod+k": ⌘K on Mac, Ctrl+K elsewhere (also works while typing)
 * - "?", "c", "escape", "arrowleft": a single key (ignored while typing, except Escape)
 * - "g d": press g, then d within a second (ignored while typing)
 */
export function useHotkeys(bindings: Record<string, (event: KeyboardEvent) => void>) {
    const bindingsRef = useRef(bindings);
    bindingsRef.current = bindings;

    useEffect(() => {
        const ownPrefixes = Object.keys(bindingsRef.current)
            .filter((c) => c.includes(' '))
            .map((c) => c.split(' ')[0].toLowerCase());
        ownPrefixes.forEach((p) => PREFIXES.add(p));

        const onKeyDown = (event: KeyboardEvent) => {
            const key = event.key.toLowerCase();
            const mod = isMac ? event.metaKey : event.ctrlKey;
            const typing = isTyping(event.target);

            for (const [combo, handler] of Object.entries(bindingsRef.current)) {
                const lower = combo.toLowerCase();

                if (lower.startsWith('mod+')) {
                    if (mod && key === lower.slice(4)) {
                        event.preventDefault();
                        handler(event);
                        return;
                    }
                    continue;
                }

                if ((typing && key !== 'escape') || event.metaKey || event.ctrlKey || event.altKey) continue;

                const parts = lower.split(' ');
                // The prefix was pressed by an earlier keydown (not this one).
                if (parts.length === 2 && sequence.prefix === parts[0] && sequence.at !== event.timeStamp && key === parts[1]) {
                    event.preventDefault();
                    sequence.prefix = null;
                    handler(event);
                    return;
                }

                // Never treat the second key of a sequence ("c" in "g c") as its own shortcut.
                if (parts.length === 1 && key === parts[0] && sequence.secondAt !== event.timeStamp && sequence.at !== event.timeStamp) {
                    event.preventDefault();
                    handler(event);
                    return;
                }
            }
        };

        // Track prefixes once per keydown, in the capture phase, before any handler runs.
        const trackPrefix = (event: KeyboardEvent) => {
            const key = event.key.toLowerCase();
            if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
            if (sequence.prefix !== null && sequence.at !== event.timeStamp) {
                // The second key of a sequence: let handlers see the prefix, then clear it.
                sequence.secondAt = event.timeStamp;
                setTimeout(() => (sequence.prefix = null), 0);
                return;
            }
            if (PREFIXES.has(key)) startSequence(key, event.timeStamp);
        };

        window.addEventListener('keydown', trackPrefix, true);
        window.addEventListener('keydown', onKeyDown);
        return () => {
            window.removeEventListener('keydown', trackPrefix, true);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, []);
}
