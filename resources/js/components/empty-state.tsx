import { cn } from '@/lib/utils';
import { type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: ReactNode;
    className?: string;
}

// An empty screen is an invitation to act: say what goes here and how to add it.
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
    return (
        <div className={cn('flex flex-col items-center justify-center px-6 py-16 text-center', className)}>
            <div className="bg-muted mb-5 flex size-12 items-center justify-center rounded-full">
                <Icon className="text-muted-foreground size-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            <p className="text-muted-foreground mt-1.5 max-w-sm text-sm text-pretty">{description}</p>
            {action && <div className="mt-6">{action}</div>}
        </div>
    );
}
