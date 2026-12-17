import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader } from '@/components/ui/sidebar';
import { WorkspaceSwitcher } from '@/components/workspace-switcher';
import { type NavItem, type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Building2, FolderKanban, LayoutGrid, Palette, ReceiptText, Users } from 'lucide-react';

export function AppSidebar() {
    const { workspace } = usePage<SharedData>().props;
    const isStaff = workspace?.role !== 'client';

    const items: NavItem[] = [
        { title: 'Dashboard', url: '/dashboard', icon: LayoutGrid },
        { title: 'Projects', url: '/projects', icon: FolderKanban },
        { title: 'Invoices', url: '/invoices', icon: ReceiptText },
        ...(isStaff
            ? [
                  { title: 'Clients', url: '/clients', icon: Building2 },
                  { title: 'Team', url: '/team', icon: Users },
              ]
            : []),
        { title: 'Design system', url: '/design-system', icon: Palette },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <WorkspaceSwitcher />
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={items} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
