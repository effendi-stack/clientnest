import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import { FolderPlus } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

function greeting(date = new Date()) {
    const hour = date.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
}

export default function Dashboard() {
    const { auth } = usePage<SharedData>().props;
    const firstName = auth.user.name.split(' ')[0];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-8">
                <header className="space-y-1">
                    <h1 className="text-[28px] leading-tight font-semibold tracking-tight">
                        {greeting()}, {firstName}
                    </h1>
                    <p className="text-muted-foreground text-[15px]">Here’s what needs your attention across your projects.</p>
                </header>

                <section
                    aria-labelledby="empty-projects"
                    className="bg-card flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed px-6 py-20 text-center"
                >
                    <div className="bg-muted mb-5 flex size-12 items-center justify-center rounded-full">
                        <FolderPlus className="text-muted-foreground size-5" />
                    </div>
                    <h2 id="empty-projects" className="text-lg font-semibold tracking-tight">
                        No projects yet
                    </h2>
                    <p className="text-muted-foreground mt-1.5 max-w-sm text-sm text-pretty">
                        Create a project to share designs with your client, collect their feedback and get each version approved.
                    </p>
                    <Button className="mt-6" disabled title="Projects arrive in week 3">
                        Create project
                    </Button>
                </section>
            </div>
        </AppLayout>
    );
}
