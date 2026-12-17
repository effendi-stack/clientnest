import { type ReactNode } from 'react';

interface PageHeaderProps {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
    return (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-1">
                <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
                {description && <p className="text-muted-foreground max-w-2xl text-[15px] text-pretty">{description}</p>}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
    );
}

// Shared page frame: same width and spacing on every screen.
export function PageContainer({ children }: { children: ReactNode }) {
    return <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-8">{children}</div>;
}
