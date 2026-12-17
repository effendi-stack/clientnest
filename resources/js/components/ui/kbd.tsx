import { cn } from '@/lib/utils';
import * as React from 'react';

export function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
    return (
        <kbd
            className={cn(
                'bg-muted text-muted-foreground inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans text-[11px] font-medium',
                className,
            )}
            {...props}
        />
    );
}
