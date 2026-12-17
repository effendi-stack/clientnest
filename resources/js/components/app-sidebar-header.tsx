import { Breadcrumbs } from '@/components/breadcrumbs';
import { useCommandPalette } from '@/components/command-palette';
import { Kbd } from '@/components/ui/kbd';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { modKeyLabel } from '@/hooks/use-hotkeys';
import { type BreadcrumbItem as BreadcrumbItemType } from '@/types';
import { Search } from 'lucide-react';

export function AppSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
    const { openPalette } = useCommandPalette();

    return (
        <header className="border-sidebar-border/50 flex h-16 shrink-0 items-center gap-2 border-b px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            <button
                type="button"
                onClick={openPalette}
                className="text-muted-foreground hover:text-foreground hover:bg-accent flex h-9 items-center gap-2 rounded-md border bg-transparent px-3 text-sm transition-colors sm:w-60"
            >
                <Search className="size-4" />
                <span className="hidden flex-1 text-left sm:inline">Search…</span>
                <span className="hidden gap-1 sm:flex">
                    <Kbd>{modKeyLabel}</Kbd>
                    <Kbd>K</Kbd>
                </span>
                <span className="sr-only sm:hidden">Search</span>
            </button>
        </header>
    );
}
