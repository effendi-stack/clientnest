import { ActivityFeed } from '@/components/activity-feed';
import { EmptyState } from '@/components/empty-state';
import { PageContainer, PageHeader } from '@/components/page-header';
import { ProjectFormDialog } from '@/components/project-form-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { dueLabel, formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type ClientOption, type FeedItem, type Project, type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { FolderPlus, Plus } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];

interface Props {
    stats: { active: number; review: number; due_soon: number; overdue: number; budget_cents: number };
    upcoming: Project[];
    canCreate: boolean;
    hasProjects: boolean;
    clients: ClientOption[];
    activity: FeedItem[];
}

function greeting(date = new Date()) {
    const hour = date.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
}

function summary({ active, review, overdue }: Props['stats'], canCreate: boolean) {
    if (active === 0) return 'No active projects right now.';
    const parts = [`${active} active project${active === 1 ? '' : 's'}`];
    if (review > 0) parts.push(`${review} ${canCreate ? 'waiting on client review' : 'waiting for your review'}`);
    if (overdue > 0) parts.push(`${overdue} overdue`);
    return parts.length === 1 ? `${parts[0]}.` : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}.`;
}

export default function Dashboard({ stats, upcoming, canCreate, hasProjects, clients, activity }: Props) {
    const { auth, workspace } = usePage<SharedData>().props;
    const [creating, setCreating] = useState(false);
    const firstName = auth.user.name.split(' ')[0];

    const figures = [
        { label: 'Active projects', value: String(stats.active) },
        { label: canCreate ? 'Waiting on client' : 'Waiting for you', value: String(stats.review) },
        { label: 'Due in the next 2 weeks', value: String(stats.due_soon) },
        ...(canCreate ? [{ label: 'Value of active work', value: formatMoney(stats.budget_cents) }] : []),
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <PageContainer>
                <PageHeader
                    title={`${greeting()}, ${firstName}`}
                    description={hasProjects ? summary(stats, canCreate) : `Welcome to ${workspace?.name}.`}
                    actions={
                        canCreate &&
                        hasProjects && (
                            <Button onClick={() => setCreating(true)}>
                                <Plus /> Create project
                            </Button>
                        )
                    }
                />

                {!hasProjects ? (
                    <section className="bg-card flex flex-1 items-center justify-center rounded-lg border border-dashed">
                        <EmptyState
                            icon={FolderPlus}
                            title={canCreate ? 'No projects yet' : 'Nothing to review yet'}
                            description={
                                canCreate
                                    ? 'Create a project to share designs with your client, collect their feedback and get each version approved.'
                                    : 'When the agency adds you to a project, it will show up here.'
                            }
                            action={
                                canCreate && (
                                    <Button onClick={() => setCreating(true)}>
                                        <Plus /> Create project
                                    </Button>
                                )
                            }
                        />
                    </section>
                ) : (
                    <>
                        <dl
                            className={cn(
                                'bg-card grid divide-y rounded-lg border sm:divide-x sm:divide-y-0',
                                canCreate ? 'sm:grid-cols-4' : 'sm:grid-cols-3',
                            )}
                        >
                            {figures.map((f) => (
                                <div key={f.label} className="p-5">
                                    <dt className="text-muted-foreground text-sm">{f.label}</dt>
                                    <dd className="tabular mt-1 text-2xl font-semibold tracking-tight">{f.value}</dd>
                                </div>
                            ))}
                        </dl>

                        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
                            <section aria-labelledby="upcoming-title" className="space-y-3">
                                <div className="flex items-baseline justify-between">
                                    <h2 id="upcoming-title" className="text-lg font-semibold tracking-tight">
                                        Coming up
                                    </h2>
                                    <Link
                                        href={route('projects.index')}
                                        className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 hover:underline"
                                    >
                                        All projects
                                    </Link>
                                </div>
                                {upcoming.length === 0 ? (
                                    <p className="text-muted-foreground bg-card rounded-lg border p-6 text-sm">
                                        Every active project is done. Nice work.
                                    </p>
                                ) : (
                                    <ul className="bg-card divide-y rounded-lg border">
                                        {upcoming.map((p) => {
                                            const due = dueLabel(p.due_date);
                                            return (
                                                <li key={p.id}>
                                                    <Link
                                                        href={route('projects.show', p.id)}
                                                        className="hover:bg-muted/50 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_150px_140px]"
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="truncate font-medium">{p.name}</p>
                                                            <p className="text-muted-foreground truncate text-xs">{p.client?.name}</p>
                                                        </div>
                                                        <div className="sm:order-none">
                                                            <StatusBadge status={p.status} />
                                                        </div>
                                                        <div className="tabular col-span-2 text-sm sm:col-span-1 sm:text-right">
                                                            <span className="sm:block">{formatDate(p.due_date)}</span>
                                                            {due && (
                                                                <span
                                                                    className={cn(
                                                                        'ml-2 text-xs sm:ml-0 sm:block',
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
                                                        </div>
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </section>
                            <section aria-labelledby="activity-title" className="space-y-3">
                                <h2 id="activity-title" className="text-lg font-semibold tracking-tight">
                                    Recent activity
                                </h2>
                                <ActivityFeed items={activity} showProject />
                            </section>
                        </div>
                    </>
                )}
            </PageContainer>
            {canCreate && <ProjectFormDialog open={creating} onOpenChange={setCreating} clients={clients} />}
        </AppLayout>
    );
}
