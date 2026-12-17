import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';
import { useAppearance } from '@/hooks/use-appearance';
import { modKeyLabel, useHotkeys } from '@/hooks/use-hotkeys';
import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import {
    Building2,
    FolderKanban,
    KeyRound,
    Keyboard,
    LayoutGrid,
    LogOut,
    Monitor,
    Moon,
    Palette,
    Plus,
    ReceiptText,
    Sun,
    SunMoon,
    User,
    Users,
} from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type Ctx = { openPalette: () => void; openShortcuts: () => void };
const CommandPaletteContext = createContext<Ctx>({ openPalette: () => {}, openShortcuts: () => {} });
export const useCommandPalette = () => useContext(CommandPaletteContext);

const pages = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid, shortcut: ['G', 'D'] },
    { label: 'Projects', href: '/projects', icon: FolderKanban, shortcut: ['G', 'P'] },
    { label: 'Invoices', href: '/invoices', icon: ReceiptText, shortcut: ['G', 'I'] },
    { label: 'Clients', href: '/clients', icon: Building2, shortcut: ['G', 'C'], staffOnly: true },
    { label: 'Team', href: '/team', icon: Users, shortcut: ['G', 'T'], staffOnly: true },
    { label: 'Design system', href: '/design-system', icon: Palette, shortcut: ['G', 'S'] },
    { label: 'Profile settings', href: '/settings/profile', icon: User },
    { label: 'Password', href: '/settings/password', icon: KeyRound },
    { label: 'Appearance', href: '/settings/appearance', icon: SunMoon },
];

const shortcuts = [
    { keys: [modKeyLabel, 'K'], label: 'Open the command palette' },
    { keys: ['?'], label: 'Show keyboard shortcuts' },
    { keys: ['G', 'D'], label: 'Go to dashboard' },
    { keys: ['G', 'P'], label: 'Go to projects' },
    { keys: ['G', 'I'], label: 'Go to invoices' },
    { keys: ['G', 'C'], label: 'Go to clients' },
    { keys: ['G', 'T'], label: 'Go to team' },
    { keys: ['G', 'S'], label: 'Go to design system' },
];

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const { updateAppearance } = useAppearance();
    const { workspace } = usePage<SharedData>().props;
    const isStaff = workspace?.role !== 'client';

    const run = useCallback((action: () => void) => {
        setPaletteOpen(false);
        action();
    }, []);

    useHotkeys({
        'mod+k': () => setPaletteOpen((open) => !open),
        '?': () => setShortcutsOpen(true),
        'g d': () => router.visit('/dashboard'),
        'g p': () => router.visit('/projects'),
        'g i': () => router.visit('/invoices'),
        'g c': () => isStaff && router.visit('/clients'),
        'g t': () => isStaff && router.visit('/team'),
        'g s': () => router.visit('/design-system'),
    });

    const value = useMemo(() => ({ openPalette: () => setPaletteOpen(true), openShortcuts: () => setShortcutsOpen(true) }), []);

    return (
        <CommandPaletteContext.Provider value={value}>
            {children}

            <CommandDialog
                open={paletteOpen}
                onOpenChange={setPaletteOpen}
                title="Command palette"
                description="Search for a page or an action to run"
            >
                <CommandInput placeholder="Search pages and actions…" />
                <CommandList>
                    <CommandEmpty>Nothing matches that. Try a page name like “settings”.</CommandEmpty>
                    {isStaff && (
                        <CommandGroup heading="Create">
                            <CommandItem value="Create project" onSelect={() => run(() => router.visit('/projects?new=1'))}>
                                <Plus className="text-muted-foreground" /> Create project
                            </CommandItem>
                            <CommandItem value="Add client" onSelect={() => run(() => router.visit('/clients?new=1'))}>
                                <Plus className="text-muted-foreground" /> Add client
                            </CommandItem>
                            <CommandItem value="Create invoice" onSelect={() => run(() => router.visit('/invoices/create'))}>
                                <Plus className="text-muted-foreground" /> Create invoice
                            </CommandItem>
                            <CommandItem value="Invite someone by email" onSelect={() => run(() => router.visit('/team?invite=1'))}>
                                <Plus className="text-muted-foreground" /> Invite someone
                            </CommandItem>
                        </CommandGroup>
                    )}
                    <CommandGroup heading="Go to">
                        {pages
                            .filter((page) => isStaff || !page.staffOnly)
                            .map((page) => (
                                <CommandItem key={page.href} value={page.label} onSelect={() => run(() => router.visit(page.href))}>
                                    <page.icon className="text-muted-foreground" />
                                    <span className="flex-1">{page.label}</span>
                                    {page.shortcut && (
                                        <span className="flex gap-1">
                                            {page.shortcut.map((k) => (
                                                <Kbd key={k}>{k}</Kbd>
                                            ))}
                                        </span>
                                    )}
                                </CommandItem>
                            ))}
                    </CommandGroup>
                    <CommandGroup heading="Theme">
                        <CommandItem value="Light theme" onSelect={() => run(() => updateAppearance('light'))}>
                            <Sun className="text-muted-foreground" /> Light theme
                        </CommandItem>
                        <CommandItem value="Dark theme" onSelect={() => run(() => updateAppearance('dark'))}>
                            <Moon className="text-muted-foreground" /> Dark theme
                        </CommandItem>
                        <CommandItem value="Match system theme" onSelect={() => run(() => updateAppearance('system'))}>
                            <Monitor className="text-muted-foreground" /> Match system theme
                        </CommandItem>
                    </CommandGroup>
                    <CommandGroup heading="Help and account">
                        <CommandItem value="Keyboard shortcuts" onSelect={() => run(() => setShortcutsOpen(true))}>
                            <Keyboard className="text-muted-foreground" />
                            <span className="flex-1">Keyboard shortcuts</span>
                            <Kbd>?</Kbd>
                        </CommandItem>
                        <CommandItem value="Log out" onSelect={() => run(() => router.post(route('logout')))}>
                            <LogOut className="text-muted-foreground" /> Log out
                        </CommandItem>
                    </CommandGroup>
                </CommandList>
            </CommandDialog>

            <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Keyboard shortcuts</DialogTitle>
                        <DialogDescription>Move around ClientNest without the mouse.</DialogDescription>
                    </DialogHeader>
                    <ul className="divide-y">
                        {shortcuts.map((s) => (
                            <li key={s.label} className="flex items-center justify-between py-2.5 text-sm">
                                <span>{s.label}</span>
                                <span className="flex items-center gap-1">
                                    {s.keys.map((k, i) => (
                                        <Kbd key={i}>{k}</Kbd>
                                    ))}
                                </span>
                            </li>
                        ))}
                    </ul>
                </DialogContent>
            </Dialog>
        </CommandPaletteContext.Provider>
    );
}
