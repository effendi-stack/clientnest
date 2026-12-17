import { useCommandPalette } from '@/components/command-palette';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { PageContainer, PageHeader } from '@/components/page-header';
import { StatusBadge, type DeliverableStatus, type InvoiceStatus, type ProjectStatus } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Kbd } from '@/components/ui/kbd';
import { Textarea } from '@/components/ui/textarea';
import { modKeyLabel } from '@/hooks/use-hotkeys';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import { FileImage, LoaderCircle, Plus } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Design system', href: '/design-system' }];

const sections = [
    { id: 'colour', title: 'Colour' },
    { id: 'type', title: 'Type' },
    { id: 'buttons', title: 'Buttons' },
    { id: 'status', title: 'Status' },
    { id: 'table', title: 'Data table' },
    { id: 'forms', title: 'Forms' },
    { id: 'feedback', title: 'Feedback' },
    { id: 'empty', title: 'Empty states' },
];

const colours = [
    { name: 'Ink', token: 'bg-ink', role: 'Text, sidebar, hero panels' },
    { name: 'Proof indigo', token: 'bg-primary', role: 'Primary actions, focus, highlights' },
    { name: 'Paper', token: 'bg-background', role: 'Page background' },
    { name: 'Card', token: 'bg-card', role: 'Raised surfaces' },
    { name: 'Graphite', token: 'bg-muted-foreground', role: 'Secondary text' },
    { name: 'Rule', token: 'bg-border', role: 'Borders and dividers' },
    { name: 'Markup', token: 'bg-markup', role: 'Feedback pins only' },
    { name: 'Approved', token: 'bg-approved', role: 'Approvals, paid' },
    { name: 'Changes', token: 'bg-changes', role: 'Changes requested, in review' },
];

const typeScale = [
    { size: 'text-[40px]', spec: '40 / Semibold', sample: 'Homepage redesign' },
    { size: 'text-[28px]', spec: '28 / Semibold', sample: 'Good morning, Aisyah' },
    { size: 'text-xl', spec: '20 / Semibold', sample: 'Deliverables waiting for you' },
    { size: 'text-[15px]', spec: '15 / Regular', sample: 'Pin a comment where you want a change, then approve each version.' },
    { size: 'text-sm', spec: '14 / Regular', sample: 'Uploaded by Hafiz on 12 Dec, version 3' },
    { size: 'text-xs', spec: '12 / Medium', sample: 'Due in 4 days' },
];

type Project = { name: string; client: string; status: ProjectStatus; due: string; budget: number };

const projects: Project[] = [
    { name: 'Homepage redesign', client: 'Kopi Hartal', status: 'review', due: '2027-01-08', budget: 18500 },
    { name: 'Brand refresh', client: 'Seri Wangi Florist', status: 'in_progress', due: '2027-01-22', budget: 12000 },
    { name: 'Mobile app UI', client: 'Gerak Fitness', status: 'planning', due: '2027-02-14', budget: 42000 },
    { name: 'Product launch site', client: 'Tenun Studio', status: 'done', due: '2026-11-30', budget: 9800 },
    { name: 'Annual report', client: 'Baiduri Properties', status: 'in_progress', due: '2027-01-15', budget: 15600 },
    { name: 'E-commerce revamp', client: 'Kasut Lab', status: 'review', due: '2027-01-05', budget: 36000 },
    { name: 'Menu and signage', client: 'Kopi Hartal', status: 'done', due: '2026-10-18', budget: 4200 },
    { name: 'Investor deck', client: 'Gerak Fitness', status: 'planning', due: '2027-03-01', budget: 6500 },
    { name: 'Website care plan', client: 'Seri Wangi Florist', status: 'in_progress', due: '2027-06-30', budget: 7200 },
    { name: 'Packaging system', client: 'Tenun Studio', status: 'planning', due: '2027-02-28', budget: 21000 },
];

const ringgit = new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR', maximumFractionDigits: 0 });
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const columns: ColumnDef<Project, unknown>[] = [
    {
        accessorKey: 'name',
        header: 'Project',
        cell: ({ row }) => (
            <div>
                <p className="font-medium">{row.original.name}</p>
                <p className="text-muted-foreground text-xs">{row.original.client}</p>
            </div>
        ),
    },
    { accessorKey: 'client', header: 'Client' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
        accessorKey: 'due',
        header: 'Due',
        cell: ({ row }) => <span className="tabular">{shortDate.format(new Date(row.original.due))}</span>,
    },
    {
        accessorKey: 'budget',
        header: 'Budget',
        meta: { align: 'right' },
        cell: ({ row }) => <span className="tabular">{ringgit.format(row.original.budget)}</span>,
    },
];

const deliverableStatuses: DeliverableStatus[] = ['pending', 'approved', 'changes_requested'];
const projectStatuses: ProjectStatus[] = ['planning', 'in_progress', 'review', 'done'];
const invoiceStatuses: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue'];

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
    return (
        <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 border-t pt-8">
            <div className="mb-6 max-w-2xl space-y-1">
                <h2 id={`${id}-title`} className="text-xl font-semibold tracking-tight">
                    {title}
                </h2>
                <p className="text-muted-foreground text-sm text-pretty">{description}</p>
            </div>
            {children}
        </section>
    );
}

function DemoForm() {
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({ project_name: '', client_email: '', brief: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post(route('design-system.demo'), { preserveScroll: true, onSuccess: () => reset() });
    };

    return (
        <form onSubmit={submit} noValidate className="bg-card grid max-w-xl gap-5 rounded-lg border p-6">
            <FormField label="Project name" error={errors.project_name}>
                {(field) => (
                    <Input
                        {...field}
                        value={data.project_name}
                        onChange={(e) => setData('project_name', e.target.value)}
                        placeholder="Homepage redesign"
                    />
                )}
            </FormField>
            <FormField label="Client email" hint="We’ll send them an invite to review the work." error={errors.client_email}>
                {(field) => (
                    <Input
                        {...field}
                        type="email"
                        value={data.client_email}
                        onChange={(e) => setData('client_email', e.target.value)}
                        placeholder="name@company.com"
                    />
                )}
            </FormField>
            <FormField label="Brief" optional error={errors.brief}>
                {(field) => (
                    <Textarea
                        {...field}
                        value={data.brief}
                        onChange={(e) => setData('brief', e.target.value)}
                        placeholder="What are we making, and for whom?"
                    />
                )}
            </FormField>
            <div className="flex gap-2">
                <Button type="submit" disabled={processing}>
                    {processing && <LoaderCircle className="animate-spin" />}
                    Save project details
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                        reset();
                        clearErrors();
                    }}
                >
                    Clear
                </Button>
            </div>
        </form>
    );
}

export default function DesignSystem() {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const { openPalette, openShortcuts } = useCommandPalette();

    const deleteProject = () => {
        setDeleting(true);
        setTimeout(() => {
            setDeleting(false);
            setConfirmOpen(false);
            toast.success('Project deleted.', { description: 'Homepage redesign and its 12 files were removed.' });
        }, 900);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Design system" />
            <PageContainer>
                <PageHeader
                    title="Design system"
                    description="Every screen in ClientNest is built from these pieces. Use them as they are before making anything new."
                />

                <nav aria-label="Sections" className="-mt-2 flex flex-wrap gap-1.5">
                    {sections.map((s) => (
                        <a
                            key={s.id}
                            href={`#${s.id}`}
                            className="text-muted-foreground hover:bg-accent hover:text-foreground rounded-full border px-3 py-1 text-sm"
                        >
                            {s.title}
                        </a>
                    ))}
                </nav>

                <Section
                    id="colour"
                    title="Colour"
                    description="Ink on paper. Red is kept for feedback pins, so a client’s marks never compete with the interface."
                >
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        {colours.map((c) => (
                            <div key={c.name} className="space-y-2">
                                <div className={`${c.token} h-16 rounded-md border`} />
                                <div>
                                    <p className="text-sm font-medium">{c.name}</p>
                                    <p className="text-muted-foreground text-xs">{c.role}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </Section>

                <Section
                    id="type"
                    title="Type"
                    description="Schibsted Grotesk throughout. Numbers in tables and money use tabular figures so columns line up."
                >
                    <dl className="divide-y">
                        {typeScale.map((t) => (
                            <div key={t.spec} className="grid gap-1 py-3 sm:grid-cols-[140px_1fr] sm:items-baseline sm:gap-6">
                                <dt className="text-muted-foreground text-xs">{t.spec}</dt>
                                <dd
                                    className={`${t.size} leading-tight ${t.spec.includes('Semibold') ? 'font-semibold tracking-tight' : t.spec.includes('Medium') ? 'font-medium' : ''}`}
                                >
                                    {t.sample}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </Section>

                <Section
                    id="buttons"
                    title="Buttons"
                    description="One primary action per screen. Labels say exactly what happens: “Send invoice”, never “Submit”."
                >
                    <div className="flex flex-wrap items-center gap-3">
                        <Button>
                            <Plus /> Create project
                        </Button>
                        <Button variant="outline">Request changes</Button>
                        <Button variant="secondary">Download files</Button>
                        <Button variant="ghost">Cancel</Button>
                        <Button variant="destructive">Delete project</Button>
                        <Button disabled>
                            <LoaderCircle className="animate-spin" /> Uploading
                        </Button>
                    </div>
                </Section>

                <Section
                    id="status"
                    title="Status"
                    description="Every status in the product comes from one component, so “Approved” looks the same on a design, a project and an invoice."
                >
                    <div className="grid gap-6 sm:grid-cols-3">
                        {[
                            { label: 'Projects', items: projectStatuses },
                            { label: 'Deliverables', items: deliverableStatuses },
                            { label: 'Invoices', items: invoiceStatuses },
                        ].map((group) => (
                            <div key={group.label} className="space-y-3">
                                <h3 className="text-sm font-medium">{group.label}</h3>
                                <div className="flex flex-wrap gap-2">
                                    {group.items.map((s) => (
                                        <StatusBadge key={s} status={s} />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </Section>

                <Section
                    id="table"
                    title="Data table"
                    description="Sort by any column header, search across every field, and page through long lists."
                >
                    <DataTable
                        columns={columns}
                        hiddenColumns={['client']}
                        data={projects}
                        searchPlaceholder="Search projects or clients"
                        pageSize={5}
                    />
                </Section>

                <Section
                    id="forms"
                    title="Forms"
                    description="This form is checked by the server. Submit it empty to see the errors, then fill it in to see the success toast."
                >
                    <DemoForm />
                </Section>

                <Section
                    id="feedback"
                    title="Feedback"
                    description="Toasts confirm what just happened using the same words as the button. Risky actions ask first and name the consequence."
                >
                    <div className="flex flex-wrap gap-3">
                        <Button variant="outline" onClick={() => toast.success('Homepage v3 approved.')}>
                            Show success toast
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => toast.warning('Changes requested on Homepage v3.', { description: 'Aisyah left 3 comments.' })}
                        >
                            Show changes toast
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() =>
                                toast.error('Upload failed: the file is larger than 50 MB.', { description: 'Compress it or upload a PDF instead.' })
                            }
                        >
                            Show error toast
                        </Button>
                        <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                            Delete project
                        </Button>
                    </div>
                    <div className="text-muted-foreground mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                        <button type="button" onClick={openPalette} className="hover:text-foreground inline-flex items-center gap-2">
                            Open the command palette <Kbd>{modKeyLabel}</Kbd>
                            <Kbd>K</Kbd>
                        </button>
                        <button type="button" onClick={openShortcuts} className="hover:text-foreground inline-flex items-center gap-2">
                            See all shortcuts <Kbd>?</Kbd>
                        </button>
                    </div>
                    <ConfirmDialog
                        open={confirmOpen}
                        onOpenChange={setConfirmOpen}
                        title="Delete “Homepage redesign”?"
                        description="This removes the project, its 12 files and all client comments. This can’t be undone."
                        confirmLabel="Delete project"
                        destructive
                        processing={deleting}
                        onConfirm={deleteProject}
                    />
                </Section>

                <Section id="empty" title="Empty states" description="An empty screen says what belongs there and how to add the first one.">
                    <div className="bg-card rounded-lg border border-dashed">
                        <EmptyState
                            icon={FileImage}
                            title="No designs uploaded yet"
                            description="Upload a design and your client can pin comments on it and approve each version."
                            action={
                                <Button variant="outline">
                                    <Plus /> Upload design
                                </Button>
                            }
                        />
                    </div>
                </Section>
            </PageContainer>
        </AppLayout>
    );
}
