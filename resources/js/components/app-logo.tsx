import { cn } from '@/lib/utils';
import AppLogoIcon from './app-logo-icon';

/** The wordmark: lowercase, with the dot of the i set in markup red like a feedback pin. */
export function Wordmark({ className }: { className?: string }) {
    return (
        <span className={cn('inline-flex items-baseline text-[17px] leading-none font-bold tracking-[-0.03em]', className)} aria-label="ClientNest">
            <span aria-hidden="true">cl</span>
            <span aria-hidden="true" className="relative">
                ı<span className="bg-markup absolute top-[0.06em] left-1/2 size-[0.2em] -translate-x-1/2 rounded-full" />
            </span>
            <span aria-hidden="true">entnest</span>
        </span>
    );
}

export default function AppLogo({ className }: { className?: string }) {
    return (
        <span className={cn('inline-flex items-center gap-2', className)}>
            <AppLogoIcon className="text-ink dark:text-ink-foreground size-7 shrink-0 [--logo-nest:var(--ink-foreground)] dark:[--logo-nest:var(--ink)]" />
            <Wordmark />
        </span>
    );
}
