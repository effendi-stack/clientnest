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
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Projects', href: '/projects' }];

const columns: ColumnDef<Project, unknown>[] = [
    {
        accessorKey: 'name',
        header: 'Project',
        cell: ({ row }) => (
            <Link href={route('projects.show', row.original.id)} className="group block">
                <span className="font-medium group-hover:underline">{row.original.name}</span>
                <span className="text-muted-foreground block text-xs">{row.original.client?.name}</span>
            </Link>
        ),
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
                <div className="tabular">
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

export default function ProjectsIndex({ projects, clients, can }: { projects: Project[]; clients: ClientOption[]; can: { create: boolean } }) {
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
                )}
            </PageContainer>

            {can.create && <ProjectFormDialog open={creating} onOpenChange={setCreating} clients={clients} />}
        </AppLayout>
    );
}
