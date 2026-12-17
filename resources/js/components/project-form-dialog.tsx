import { FormField } from '@/components/form-field';
import { statusLabel } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { type ClientOption, type Project } from '@/types';
import { Link, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { type FormEvent } from 'react';

const statuses = ['planning', 'in_progress', 'review', 'done'] as const;

interface ProjectFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    clients: ClientOption[];
    /** Pass a project to edit it; leave out to create a new one. */
    project?: Project;
}

export function ProjectFormDialog({ open, onOpenChange, clients, project }: ProjectFormDialogProps) {
    const editing = Boolean(project);
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: project?.name ?? '',
        client_id: project?.client ? String(project.client.id) : '',
        status: project?.status ?? 'planning',
        due_date: project?.due_date ?? '',
        budget: project?.budget_cents ? String(project.budget_cents / 100) : '',
        description: project?.description ?? '',
    });

    const close = (next: boolean) => {
        if (processing) return;
        onOpenChange(next);
        if (!next) {
            clearErrors();
            if (!editing) reset();
        }
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => close(false) };
        if (project) put(route('projects.update', project.id), options);
        else post(route('projects.store'), options);
    };

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{editing ? 'Edit project' : 'Create project'}</DialogTitle>
                    <DialogDescription>
                        {editing ? 'Changes are saved for everyone on the project.' : 'You can add designs and invite the client once it’s created.'}
                    </DialogDescription>
                </DialogHeader>

                {clients.length === 0 ? (
                    <div className="bg-muted rounded-md p-4 text-sm">
                        <p className="font-medium">Add a client first</p>
                        <p className="text-muted-foreground mt-1">Every project belongs to a client, so the right people can review it.</p>
                        <Button asChild size="sm" className="mt-3">
                            <Link href={route('clients.index')}>Go to clients</Link>
                        </Button>
                    </div>
                ) : (
                    <form id="project-form" onSubmit={submit} noValidate className="grid gap-5">
                        <FormField label="Project name" error={errors.name}>
                            {(field) => (
                                <Input
                                    {...field}
                                    autoFocus
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Homepage redesign"
                                />
                            )}
                        </FormField>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField label="Client" error={errors.client_id}>
                                {({ id, ...aria }) => (
                                    <Select value={data.client_id} onValueChange={(value) => setData('client_id', value)}>
                                        <SelectTrigger id={id} {...aria}>
                                            <SelectValue placeholder="Choose a client" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {clients.map((client) => (
                                                <SelectItem key={client.id} value={String(client.id)}>
                                                    {client.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            </FormField>
                            <FormField label="Status" error={errors.status}>
                                {({ id, ...aria }) => (
                                    <Select value={data.status} onValueChange={(value) => setData('status', value as Project['status'])}>
                                        <SelectTrigger id={id} {...aria}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statuses.map((s) => (
                                                <SelectItem key={s} value={s}>
                                                    {statusLabel(s)}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            </FormField>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField label="Due date" optional error={errors.due_date}>
                                {(field) => (
                                    <Input {...field} type="date" value={data.due_date} onChange={(e) => setData('due_date', e.target.value)} />
                                )}
                            </FormField>
                            <FormField label="Budget (RM)" optional error={errors.budget}>
                                {(field) => (
                                    <Input
                                        {...field}
                                        inputMode="decimal"
                                        value={data.budget}
                                        onChange={(e) => setData('budget', e.target.value.replace(/[^\d.]/g, ''))}
                                        placeholder="12000"
                                        className="tabular"
                                    />
                                )}
                            </FormField>
                        </div>

                        <FormField label="Brief" optional error={errors.description}>
                            {(field) => (
                                <Textarea
                                    {...field}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="What are we making, and what does the client need from it?"
                                />
                            )}
                        </FormField>
                    </form>
                )}

                {clients.length > 0 && (
                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={() => close(false)} disabled={processing}>
                            Cancel
                        </Button>
                        <Button type="submit" form="project-form" disabled={processing}>
                            {processing && <LoaderCircle className="animate-spin" />}
                            {editing ? 'Save changes' : 'Create project'}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}
