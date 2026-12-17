import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { PageContainer, PageHeader } from '@/components/page-header';
import { ProjectFormDialog } from '@/components/project-form-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { dueLabel, formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type ClientOption, type Project } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import { FolderPlus, Plus, Users } from 'lucide-react';
import { createContext, useContext, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Projects', href: '/projects' }];

// Project id => newest design image, shown as a small cover beside the name.
const CoversContext = createContext<Record<number, string>>({});

const initials = (name: string) =>
    name
        .split(' ')
        .filter((w) => !['and', 'of', 'the', '&'].includes(w.toLowerCase()))
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase();

function ProjectCell({ project }: { project: Project }) {
    const cover = useContext(CoversContext)[project.id];
    return (
        <Link href={route('projects.show', project.id)} className="group flex items-center gap-3">
            <span className="bg-muted relative h-9 w-12 shrink-0 overflow-hidden rounded border">
                {cover ? (
                    <img src={cover} alt="" className="size-full object-cover object-top" />
                ) : (
                    <span
                        aria-hidden="true"
                        className="text-muted-foreground absolute inset-0 flex items-center justify-center text-[11px] font-semibold"
                    >
                        {initials(project.name)}
                    </span>
                )}
            </span>
            <span className="min-w-0">
                <span className="block truncate font-medium group-hover:underline">{project.name}</span>
                <span className="text-muted-foreground block truncate text-xs">{project.client?.name}</span>
            </span>
        </Link>
    );
}

const columns: ColumnDef<Project, unknown>[] = [
    {
        accessorKey: 'name',
        header: 'Project',
        cell: ({ row }) => <ProjectCell project={row.original} />,
    },
    { id: 'client', accessorFn: (p) => p.client?.name ?? '', header: 'Client' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
        accessorKey: 'due_date',
        header: 'Due',
        sortUndefined: 'last',
        cell: ({ row }) => {
            const due = dueLabel(row.original.due_date, row.original.status === 'done');
            return (
                <div className="tabular whitespace-nowrap">
                    <span>{formatDate(row.original.due_date)}</span>
                    {due && due.tone !== 'muted' && (
                        <span className={cn('block text-xs', due.tone === 'late' ? 'text-destructive' : 'text-changes')}>{due.text}</span>
                    )}
                </div>
            );
        },
    },
    {
        accessorKey: 'members_count',
        header: 'People',
        cell: ({ row }) => (
            <span className="text-muted-foreground tabular inline-flex items-center gap-1.5">
                <Users className="size-3.5" aria-hidden="true" />
                {row.original.members_count ?? 0}
            </span>
        ),
    },
    {
        accessorKey: 'budget_cents',
        header: 'Budget',
        meta: { align: 'right' },
        cell: ({ row }) => <span className="tabular">{formatMoney(row.original.budget_cents ?? 0)}</span>,
    },
];

export default function ProjectsIndex({
    projects,
    covers,
    clients,
    can,
}: {
    projects: Project[];
    covers: Record<number, string>;
    clients: ClientOption[];
    can: { create: boolean };
}) {
    // The command palette's “Create project” opens this page with ?new=1.
    const [creating, setCreating] = useState(() => can.create && new URLSearchParams(window.location.search).has('new'));

    const createButton = can.create && (
        <Button onClick={() => setCreating(true)}>
            <Plus /> Create project
        </Button>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Projects" />
            <PageContainer>
                <PageHeader
                    title="Projects"
                    description={can.create ? 'Every project in this workspace, soonest deadline first.' : 'Projects you’ve been invited to review.'}
                    actions={projects.length > 0 && createButton}
                />

                {projects.length === 0 ? (
                    <div className="bg-card rounded-lg border border-dashed">
                        <EmptyState
                            icon={FolderPlus}
                            title={can.create ? 'No projects yet' : 'Nothing to review yet'}
                            description={
                                can.create
                                    ? 'Create a project to share designs with your client, collect their feedback and get each version approved.'
                                    : 'When the agency adds you to a project, it will show up here.'
                            }
                            action={createButton}
                        />
                    </div>
                ) : (
                    <CoversContext.Provider value={covers}>
                        <DataTable
                            columns={
                                can.create
                                    ? columns
                                    : columns.filter((c) => c.id !== 'client' && !('accessorKey' in c && c.accessorKey === 'budget_cents'))
                            }
                            data={projects}
                            hiddenColumns={['client']}
                            searchPlaceholder="Search projects or clients"
                            pageSize={10}
                        />
                    </CoversContext.Provider>
                )}
            </PageContainer>

            {can.create && <ProjectFormDialog open={creating} onOpenChange={setCreating} clients={clients} />}
        </AppLayout>
    );
}
