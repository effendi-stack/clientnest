import AppLogoIcon from '@/components/app-logo-icon';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { roleLabel } from '@/lib/format';
import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { Check, ChevronsUpDown } from 'lucide-react';

export function WorkspaceSwitcher() {
    const { workspace, workspaces } = usePage<SharedData>().props;

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
                            <div className="flex aspect-square size-8 items-center justify-center">
                                <AppLogoIcon className="text-sidebar-primary size-7 fill-current" />
                            </div>
                            <div className="grid flex-1 text-left leading-tight">
                                <span className="truncate text-[15px] font-semibold tracking-tight">ClientNest</span>
                                <span className="text-muted-foreground truncate text-xs">{workspace?.name}</span>
                            </div>
                            <ChevronsUpDown className="text-muted-foreground ml-auto size-4" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width) min-w-60" align="start" sideOffset={4}>
                        <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">Workspaces</DropdownMenuLabel>
                        {workspaces.map((w) => (
                            <DropdownMenuItem
                                key={w.id}
                                onSelect={() => w.id !== workspace?.id && router.post(route('workspaces.switch', w.id))}
                                className="gap-3"
                            >
                                <div className="grid flex-1 leading-tight">
                                    <span className="truncate">{w.name}</span>
                                    <span className="text-muted-foreground text-xs">{roleLabel(w.role)}</span>
                                </div>
                                {w.id === workspace?.id && <Check className="size-4" aria-label="Current workspace" />}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
