import { DataTable } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { FormField } from '@/components/form-field';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import { Building2, LoaderCircle, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type ClientRow = { id: number; name: string; contact_name: string | null; contact_email: string | null; projects_count: number };

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Clients', href: '/clients' }];

const columns: ColumnDef<ClientRow, unknown>[] = [
    { accessorKey: 'name', header: 'Client', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    {
        accessorKey: 'contact_name',
        header: 'Contact',
        cell: ({ row }) =>
            row.original.contact_name || row.original.contact_email ? (
                <div className="leading-tight">
                    <p>{row.original.contact_name}</p>
                    <p className="text-muted-foreground text-xs">{row.original.contact_email}</p>
                </div>
            ) : (
                <span className="text-muted-foreground">—</span>
            ),
    },
    { id: 'contact_email', accessorFn: (c) => c.contact_email ?? '', header: 'Email' },
    {
        accessorKey: 'projects_count',
        header: 'Projects',
        meta: { align: 'right' },
        cell: ({ row }) => <span className="tabular">{row.original.projects_count}</span>,
    },
];

function AddClientDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({ name: '', contact_name: '', contact_email: '' });

    const close = (next: boolean) => {
        if (processing) return;
        onOpenChange(next);
        if (!next) {
            reset();
            clearErrors();
        }
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post(route('clients.store'), { preserveScroll: true, onSuccess: () => close(false) });
    };

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Add client</DialogTitle>
                    <DialogDescription>The company or brand you’re doing the work for.</DialogDescription>
                </DialogHeader>
                <form id="client-form" onSubmit={submit} noValidate className="grid gap-5">
                    <FormField label="Company name" error={errors.name}>
                        {(field) => (
                            <Input
                                {...field}
                                autoFocus
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Kopi Hartal"
                            />
                        )}
                    </FormField>
                    <FormField label="Contact person" optional error={errors.contact_name}>
                        {(field) => (
                            <Input
                                {...field}
                                value={data.contact_name}
                                onChange={(e) => setData('contact_name', e.target.value)}
                                placeholder="Aisyah Rahman"
                            />
                        )}
                    </FormField>
                    <FormField label="Contact email" optional error={errors.contact_email}>
                        {(field) => (
                            <Input
                                {...field}
                                type="email"
                                value={data.contact_email}
                                onChange={(e) => setData('contact_email', e.target.value)}
                                placeholder="name@company.com"
                            />
                        )}
                    </FormField>
                </form>
                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => close(false)} disabled={processing}>
                        Cancel
                    </Button>
                    <Button type="submit" form="client-form" disabled={processing}>
                        {processing && <LoaderCircle className="animate-spin" />}
                        Add client
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function ClientsIndex({ clients }: { clients: ClientRow[] }) {
    const [adding, setAdding] = useState(() => new URLSearchParams(window.location.search).has('new'));
    const addButton = (
        <Button onClick={() => setAdding(true)}>
            <Plus /> Add client
        </Button>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Clients" />
            <PageContainer>
                <PageHeader
                    title="Clients"
                    description="The companies you do work for. Each project belongs to one client."
                    actions={clients.length > 0 && addButton}
                />
                {clients.length === 0 ? (
                    <div className="bg-card rounded-lg border border-dashed">
                        <EmptyState
                            icon={Building2}
                            title="No clients yet"
                            description="Add the companies you work with, then create projects for them."
                            action={addButton}
                        />
                    </div>
                ) : (
                    <DataTable
                        columns={columns}
                        data={clients}
                        hiddenColumns={['contact_email']}
                        searchPlaceholder="Search clients or contacts"
                        pageSize={10}
                    />
                )}
            </PageContainer>
            <AddClientDialog open={adding} onOpenChange={setAdding} />
        </AppLayout>
    );
}
