import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes } from 'react';

interface PinMarkerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    number?: number;
    x: number;
    y: number;
    active?: boolean;
    resolved?: boolean;
    draft?: boolean;
}

/**
 * A feedback pin: the one place ClientNest uses markup red. Its point (the square
 * bottom-left corner of the teardrop) sits exactly on the spot that was clicked.
 */
export const PinMarker = forwardRef<HTMLButtonElement, PinMarkerProps>(
    ({ number, x, y, active, resolved, draft, className, style, ...props }, ref) => (
        <button
            ref={ref}
            type="button"
            style={{ left: `${x * 100}%`, top: `${y * 100}%`, ...style }}
            className={cn(
                'animate-pin absolute flex size-7 origin-bottom-left -translate-y-full items-center justify-center rounded-full rounded-bl-none text-xs font-semibold tabular-nums shadow-md ring-2 ring-white transition-[scale] outline-none focus-visible:ring-4',
                resolved ? 'bg-muted-foreground text-white' : 'bg-markup text-markup-foreground',
                active || draft ? 'z-20 scale-125' : 'z-10',
                className,
            )}
            {...props}
        >
            {resolved ? <Check className="size-3.5" aria-hidden="true" /> : number}
        </button>
    ),
);
PinMarker.displayName = 'PinMarker';
