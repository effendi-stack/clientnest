import { ActivityFeed } from '@/components/activity-feed';
import { Pipeline, type PipelineStage } from '@/components/dashboard/pipeline';
import { RevenueChart, type RevenueMonth } from '@/components/dashboard/revenue-chart';
import { EmptyState } from '@/components/empty-state';
import { PageContainer } from '@/components/page-header';
import { ProjectFormDialog } from '@/components/project-form-dialog';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import AppLayout from '@/layouts/app-layout';
import { dueLabel, formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type ClientOption, type FeedItem, type Project, type SharedData } from '@/types';
import { Deferred, Head, Link, usePage } from '@inertiajs/react';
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
    pipeline: PipelineStage[];
    revenue?: RevenueMonth[] | null;
    replyTime?: { hours: number | null; decisions: number };
}

function ReplyTime({ hours, decisions, staff }: NonNullable<Props['replyTime']> & { staff: boolean }) {
    const value =
        hours === null
            ? null
            : hours < 24
              ? { n: hours, unit: hours === 1 ? 'hour' : 'hours' }
              : { n: Math.round((hours / 24) * 10) / 10, unit: 'days' };
    return (
        <section aria-labelledby="reply-title" className="bg-card rounded-lg border p-5">
            <h2 id="reply-title" className="text-muted-foreground text-sm">
                {staff ? 'Average client reply' : 'Your average reply'}
            </h2>
            {value ? (
                <>
                    <p className="mt-1 flex items-baseline gap-1.5">
                        <span className="tabular text-2xl font-semibold tracking-tight">{value.n}</span>
                        <span className="text-muted-foreground">{value.unit}</span>
                    </p>
                    <p className="text-muted-foreground mt-2 text-xs">
                        From a new version to approval or change requests, across {decisions} decision{decisions === 1 ? '' : 's'} in the last 90
                        days.
                    </p>
                </>
            ) : (
                <p className="text-muted-foreground mt-2 text-sm">No decisions on designs in the last 90 days.</p>
            )}
        </section>
    );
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

/** Same shape as the chart row, so nothing jumps when the numbers arrive. */
function InsightsSkeleton({ staff }: { staff: boolean }) {
    const tile = (className: string) => (
        <div className={cn('bg-card space-y-3 rounded-lg border p-5', className)}>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-full" />
        </div>
    );

    return (
        <div role="status" aria-label="Loading charts" className={cn('grid gap-4', staff ? 'lg:grid-cols-[minmax(0,1fr)_320px]' : 'sm:grid-cols-2')}>
            {staff && (
                <div className="bg-card space-y-4 rounded-lg border p-5">
                    <Skeleton className="h-4 w-40" />
                    <div className="flex h-56 items-end gap-3 pt-4">
                        {[40, 65, 50, 80, 30, 90].map((h, i) => (
                            <Skeleton key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />
                        ))}
                    </div>
                </div>
            )}
            <div className={cn('grid gap-4', staff ? 'sm:grid-cols-2 lg:grid-cols-1 lg:content-start' : 'contents')}>
                {tile('')}
                {tile('h-full')}
            </div>
        </div>
    );
}

export default function Dashboard({ stats, upcoming, canCreate, hasProjects, clients, activity, pipeline, revenue, replyTime }: Props) {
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
                <section className="bg-ink text-ink-foreground relative overflow-hidden rounded-xl px-6 py-7 sm:px-8 dark:ring-1 dark:ring-white/10">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{ backgroundImage: 'radial-gradient(55% 120% at 100% 0%, rgb(67 82 212 / 0.5), transparent 70%)' }}
                    />
                    <div className="relative flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5">
                            <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{`${greeting()}, ${firstName}`}</h1>
                            <p className="text-[15px] text-white/70">{hasProjects ? summary(stats, canCreate) : `Welcome to ${workspace?.name}.`}</p>
                        </div>
                        {canCreate && hasProjects && (
                            <Button onClick={() => setCreating(true)} className="text-ink bg-white hover:bg-white/90">
                                <Plus /> Create project
                            </Button>
                        )}
                    </div>
                    {hasProjects && (
                        // Sized by the space the hero has, not the window, since the sidebar takes part of it.
                        <div className="@container relative mt-7 border-t border-white/10 pt-6">
                            <dl
                                className={cn(
                                    'grid grid-cols-2 gap-x-4 gap-y-5',
                                    canCreate ? '@2xl:grid-cols-4 @2xl:divide-x' : '@xl:grid-cols-3 @xl:divide-x',
                                    'divide-white/10',
                                )}
                            >
                                {figures.map((f, i) => (
                                    <div key={f.label} className={cn('min-w-0', canCreate ? '@2xl:px-6' : '@xl:px-6', i === 0 && 'pl-0!')}>
                                        <dt className="text-sm text-white/60">{f.label}</dt>
                                        <dd className="tabular mt-1 text-2xl leading-tight font-semibold tracking-tight @2xl:text-[28px]">
                                            {f.value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    )}
                </section>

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
                        <Deferred data={['revenue', 'replyTime']} fallback={<InsightsSkeleton staff={canCreate} />}>
                            {canCreate && revenue ? (
                                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                                    <RevenueChart data={revenue} />
                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:content-start">
                                        {replyTime && <ReplyTime {...replyTime} staff />}
                                        <Pipeline stages={pipeline} />
                                    </div>
                                </div>
                            ) : (
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {replyTime && <ReplyTime {...replyTime} staff={canCreate} />}
                                    <Pipeline stages={pipeline} />
                                </div>
                            )}
                        </Deferred>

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
