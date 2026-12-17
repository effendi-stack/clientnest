import { EmptyState } from '@/components/empty-state';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import { FolderPlus } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];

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
            <PageContainer>
                <PageHeader title={`${greeting()}, ${firstName}`} description="Here’s what needs your attention across your projects." />
                <section className="bg-card flex flex-1 items-center justify-center rounded-lg border border-dashed">
                    <EmptyState
                        icon={FolderPlus}
                        title="No projects yet"
                        description="Create a project to share designs with your client, collect their feedback and get each version approved."
                        action={
                            <Button disabled title="Projects arrive in week 3">
                                Create project
                            </Button>
                        }
                    />
                </section>
            </PageContainer>
        </AppLayout>
    );
}
