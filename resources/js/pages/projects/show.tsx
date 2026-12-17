import { ActivityFeed } from '@/components/activity-feed';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DeliverableCard } from '@/components/deliverable-card';
import { EmptyState } from '@/components/empty-state';
import { PageContainer, PageHeader } from '@/components/page-header';
import { ProjectFormDialog } from '@/components/project-form-dialog';
import { StatusBadge, statusLabel } from '@/components/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UploadDesignDialog } from '@/components/upload-design-dialog';
import { useInitials } from '@/hooks/use-initials';
import AppLayout from '@/layouts/app-layout';
import { dueLabel, formatDate, formatMoney, roleLabel } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type ClientOption, type DeliverableSummary, type FeedItem, type Project, type SharedData, type WorkspaceRole } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { FileImage, Mail, MoreHorizontal, Pencil, Trash2, Upload, UserPlus, X } from 'lucide-react';
import { useState } from 'react';

const statuses = ['planning', 'in_progress', 'review', 'done'] as const;

interface Props {
    project: Project;
    clients: ClientOption[];
    addableMembers: { id: number; name: string; role: WorkspaceRole }[];
    deliverables: DeliverableSummary[];
    activity: FeedItem[];
    maxUploadKb: number;
}

export default function ProjectShow({ project, clients, addableMembers, deliverables, activity, maxUploadKb }: Props) {
    const { auth, workspace } = usePage<SharedData>().props;
    const canInvite = workspace?.role === 'admin';
    const getInitials = useInitials();
    const [editing, setEditing] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const due = dueLabel(project.due_date, project.status === 'done');
    const members = project.members ?? [];

    const changeStatus = (status: string) =>
        router.patch(route('projects.status', project.id), { status }, { preserveScroll: true, preserveState: true });

    const addMember = (userId: number) => router.post(route('projects.members.store', project.id), { user_id: userId }, { preserveScroll: true });

    const removeMember = (userId: number) => router.delete(route('projects.members.destroy', [project.id, userId]), { preserveScroll: true });

    const destroy = () =>
        router.delete(route('projects.destroy', project.id), {
            onStart: () => setDeleting(true),
            onFinish: () => setDeleting(false),
        });

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Projects', href: '/projects' },
                { title: project.name, href: `/projects/${project.id}` },
            ]}
        >
            <Head title={project.name} />
            <PageContainer>
                <PageHeader
                    title={project.name}
                    description={project.client?.name}
                    actions={
                        project.can.update && (
                            <>
                                <Button variant="outline" onClick={() => setEditing(true)}>
                                    <Pencil /> Edit
                                </Button>
                                {project.can.delete && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="outline" size="icon" aria-label="More actions">
                                                <MoreHorizontal />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                                onSelect={() => setConfirmDelete(true)}
                                                className="text-destructive focus:text-destructive"
                                            >
                                                <Trash2 className="text-destructive" /> Delete project
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </>
                        )
                    }
                />

                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
                    <div className="space-y-8">
                        <section aria-labelledby="brief-title" className="space-y-2">
                            <h2 id="brief-title" className="text-sm font-medium">
                                Brief
                            </h2>
                            <p className={cn('text-[15px] whitespace-pre-line', !project.description && 'text-muted-foreground')}>
                                {project.description || 'No brief yet.'}
                            </p>
                        </section>

                        <section aria-labelledby="designs-title" className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h2 id="designs-title" className="text-sm font-medium">
                                    Designs <span className="text-muted-foreground tabular font-normal">{deliverables.length}</span>
                                </h2>
                                {project.can.update && deliverables.length > 0 && (
                                    <Button variant="outline" size="sm" onClick={() => setUploading(true)}>
                                        <Upload /> Upload design
                                    </Button>
                                )}
                            </div>
                            {deliverables.length === 0 ? (
                                <div className="bg-card rounded-lg border border-dashed">
                                    <EmptyState
                                        icon={FileImage}
                                        title="No designs uploaded yet"
                                        description={
                                            project.can.update
                                                ? 'Upload a design and the client can review it, then approve it or ask for changes.'
                                                : 'When the team uploads a design for you to review, it will appear here.'
                                        }
                                        action={
                                            project.can.update && (
                                                <Button variant="outline" onClick={() => setUploading(true)}>
                                                    <Upload /> Upload design
                                                </Button>
                                            )
                                        }
                                    />
                                </div>
                            ) : (
                                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                    {deliverables.map((d) => (
                                        <DeliverableCard key={d.id} projectId={project.id} deliverable={d} />
                                    ))}
                                </div>
                            )}
                        </section>

                        <section aria-labelledby="activity-title" className="space-y-3">
                            <h2 id="activity-title" className="text-sm font-medium">
                                Activity
                            </h2>
                            <ActivityFeed items={activity} />
                        </section>
                    </div>

                    <aside className="space-y-6">
                        <dl className="bg-card divide-y rounded-lg border text-sm">
                            <div className="flex items-center justify-between gap-4 p-4">
                                <dt className="text-muted-foreground">Status</dt>
                                <dd>
                                    {project.can.update ? (
                                        <Select value={project.status} onValueChange={changeStatus}>
                                            <SelectTrigger
                                                aria-label="Change status"
                                                className="h-8 w-auto gap-2 border-none px-0 shadow-none focus:ring-0"
                                            >
                                                <SelectValue>
                                                    <StatusBadge status={project.status} />
                                                </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent align="end">
                                                {statuses.map((s) => (
                                                    <SelectItem key={s} value={s}>
                                                        {statusLabel(s)}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    ) : (
                                        <StatusBadge status={project.status} />
                                    )}
                                </dd>
                            </div>
                            <div className="flex items-start justify-between gap-4 p-4">
                                <dt className="text-muted-foreground">Due</dt>
                                <dd className="tabular text-right">
                                    {formatDate(project.due_date)}
                                    {due && (
                                        <span
                                            className={cn(
                                                'block text-xs',
                                                due.tone === 'late'
                                                    ? 'text-destructive'
                                                    : due.tone === 'soon'
                                                      ? 'text-changes'
                                                      : 'text-muted-foreground',
                                            )}
                                        >
                                            {due.text}
                                        </span>
                                    )}
                                </dd>
                            </div>
                            {project.budget_cents !== undefined && (
                                <div className="flex items-center justify-between gap-4 p-4">
                                    <dt className="text-muted-foreground">Budget</dt>
                                    <dd className="tabular">{formatMoney(project.budget_cents)}</dd>
                                </div>
                            )}
                        </dl>

                        <section aria-labelledby="people-title" className="bg-card rounded-lg border">
                            <div className="flex items-center justify-between border-b p-4">
                                <h2 id="people-title" className="text-sm font-medium">
                                    People <span className="text-muted-foreground tabular font-normal">{members.length}</span>
                                </h2>
                                {project.can.update && (addableMembers.length > 0 || canInvite) && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm" className="-my-1 h-8">
                                                <UserPlus /> Add
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="min-w-56">
                                            {addableMembers.map((m) => (
                                                <DropdownMenuItem key={m.id} onSelect={() => addMember(m.id)}>
                                                    <div className="grid leading-tight">
                                                        <span>{m.name}</span>
                                                        <span className="text-muted-foreground text-xs">{roleLabel(m.role)}</span>
                                                    </div>
                                                </DropdownMenuItem>
                                            ))}
                                            {canInvite && (
                                                <>
                                                    {addableMembers.length > 0 && <DropdownMenuSeparator />}
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`${route('team.index')}?invite=1&project=${project.id}`}>
                                                            <Mail /> Invite someone new by email
                                                        </Link>
                                                    </DropdownMenuItem>
                                                </>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </div>
                            <ul className="divide-y">
                                {members.map((m) => (
                                    <li key={m.id} className="group flex items-center gap-3 px-4 py-3">
                                        <Avatar className="size-8">
                                            <AvatarFallback className="text-xs">{getInitials(m.name)}</AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0 flex-1 leading-tight">
                                            <p className="truncate text-sm font-medium">
                                                {m.name}
                                                {m.id === auth.user.id && <span className="text-muted-foreground font-normal"> (you)</span>}
                                            </p>
                                            <p className="text-muted-foreground text-xs">{roleLabel(m.role)}</p>
                                        </div>
                                        {project.can.update && m.id !== auth.user.id && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-7 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
                                                aria-label={`Remove ${m.name} from the project`}
                                                onClick={() => removeMember(m.id)}
                                            >
                                                <X className="size-3.5" />
                                            </Button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    </aside>
                </div>
            </PageContainer>

            {project.can.update && (
                <UploadDesignDialog mode="new" open={uploading} onOpenChange={setUploading} projectId={project.id} maxUploadKb={maxUploadKb} />
            )}
            {project.can.update && (
                <ProjectFormDialog key={project.id} open={editing} onOpenChange={setEditing} clients={clients} project={project} />
            )}

            <ConfirmDialog
                open={confirmDelete}
                onOpenChange={setConfirmDelete}
                title={`Delete “${project.name}”?`}
                description="This removes the project for everyone, including the client. This can’t be undone."
                confirmLabel="Delete project"
                destructive
                processing={deleting}
                onConfirm={destroy}
            />
        </AppLayout>
    );
}
