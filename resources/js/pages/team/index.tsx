import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormField } from '@/components/form-field';
import InputError from '@/components/input-error';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInitials } from '@/hooks/use-initials';
import AppLayout from '@/layouts/app-layout';
import { formatDate, roleLabel, timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { LoaderCircle, Mail, RotateCw, UserPlus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Role = 'admin' | 'member' | 'client';

interface Member {
    id: number;
    name: string;
    email: string;
    role: Role;
    joined_at: string | null;
}

interface PendingInvitation {
    id: number;
    email: string;
    role: Role;
    project: string | null;
    invited_by: string | null;
    expires_at: string;
}

interface Props {
    members: Member[];
    invitations: PendingInvitation[];
    projects: { id: number; name: string }[];
    canInvite: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Team', href: '/team' }];

const roles: { value: Role; label: string; description: string }[] = [
    { value: 'client', label: 'Client', description: 'Sees only the projects you add them to. Reviews, comments and approves.' },
    { value: 'member', label: 'Team member', description: 'Works on every project: uploads designs and sends invoices.' },
    { value: 'admin', label: 'Admin', description: 'Everything a team member can do, plus inviting people.' },
];

function InviteDialog({
    open,
    onOpenChange,
    projects,
    initialProject,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    projects: Props['projects'];
    initialProject: string;
}) {
    const { data, setData, post, processing, errors, reset, clearErrors, transform } = useForm({
        email: '',
        role: 'client' as Role,
        project_id: initialProject,
    });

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
        transform((d) => ({ ...d, project_id: d.project_id === 'none' ? '' : d.project_id }));
        post(route('team.invitations.store'), {
            preserveScroll: true,
            onSuccess: () => close(false),
        });
    };

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Invite someone</DialogTitle>
                    <DialogDescription>We’ll email them a link to join. It works for 7 days.</DialogDescription>
                </DialogHeader>
                <form id="invite-form" onSubmit={submit} noValidate className="grid gap-5">
                    <FormField label="Email address" error={errors.email}>
                        {(field) => (
                            <Input
                                {...field}
                                type="email"
                                autoFocus
                                autoComplete="off"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="name@company.com"
                            />
                        )}
                    </FormField>

                    <fieldset className="grid gap-2">
                        <legend className="mb-2 text-sm font-medium">Role</legend>
                        {roles.map((r) => (
                            <label
                                key={r.value}
                                className={cn(
                                    'hover:bg-muted/50 flex cursor-pointer gap-3 rounded-md border p-3 transition-colors',
                                    data.role === r.value && 'border-primary bg-brand-soft hover:bg-brand-soft',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="role"
                                    value={r.value}
                                    checked={data.role === r.value}
                                    onChange={() => setData('role', r.value)}
                                    className="accent-primary mt-0.5 size-4"
                                />
                                <span className="grid gap-0.5">
                                    <span className="text-sm font-medium">{r.label}</span>
                                    <span className="text-muted-foreground text-xs">{r.description}</span>
                                </span>
                            </label>
                        ))}
                        <InputError message={errors.role} />
                    </fieldset>

                    <FormField
                        label="Add to a project"
                        optional
                        hint={data.role === 'client' ? 'Clients only see projects they’re added to.' : undefined}
                        error={errors.project_id}
                    >
                        {({ id, ...aria }) => (
                            <Select value={data.project_id} onValueChange={(value) => setData('project_id', value)}>
                                <SelectTrigger id={id} {...aria}>
                                    <SelectValue placeholder="No project yet" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No project yet</SelectItem>
                                    {projects.map((p) => (
                                        <SelectItem key={p.id} value={String(p.id)}>
                                            {p.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </FormField>
                </form>
                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => close(false)} disabled={processing}>
                        Cancel
                    </Button>
                    <Button type="submit" form="invite-form" disabled={processing}>
                        {processing ? <LoaderCircle className="animate-spin" /> : <Mail />}
                        Send invitation
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function TeamIndex({ members, invitations, projects, canInvite }: Props) {
    const { auth, workspace } = usePage<SharedData>().props;
    const getInitials = useInitials();
    const params = new URLSearchParams(window.location.search);
    const [inviting, setInviting] = useState(() => canInvite && params.has('invite'));
    const [revoking, setRevoking] = useState<PendingInvitation | null>(null);
    const [busy, setBusy] = useState<number | null>(null);

    const resend = (invitation: PendingInvitation) =>
        router.post(
            route('team.invitations.resend', invitation.id),
            {},
            {
                preserveScroll: true,
                onStart: () => setBusy(invitation.id),
                onFinish: () => setBusy(null),
            },
        );

    const revoke = () =>
        revoking &&
        router.delete(route('team.invitations.destroy', revoking.id), {
            preserveScroll: true,
            onStart: () => setBusy(revoking.id),
            onFinish: () => {
                setBusy(null);
                setRevoking(null);
            },
        });

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Team" />
            <PageContainer>
                <PageHeader
                    title="Team"
                    description={`Everyone in ${workspace?.name}: your team and the clients you work with.`}
                    actions={
                        canInvite && (
                            <Button onClick={() => setInviting(true)}>
                                <UserPlus /> Invite someone
                            </Button>
                        )
                    }
                />

                {canInvite && invitations.length > 0 && (
                    <section aria-labelledby="pending-title" className="space-y-3">
                        <h2 id="pending-title" className="text-lg font-semibold tracking-tight">
                            Waiting to join <span className="text-muted-foreground tabular font-normal">{invitations.length}</span>
                        </h2>
                        <ul className="bg-card divide-y rounded-lg border">
                            {invitations.map((i) => (
                                <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5">
                                    <span className="bg-brand-soft text-primary flex size-9 shrink-0 items-center justify-center rounded-full">
                                        <Mail className="size-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0 flex-1 basis-56">
                                        <p className="truncate font-medium">{i.email}</p>
                                        <p className="text-muted-foreground text-xs">
                                            {roleLabel(i.role)}
                                            {i.project && ` on ${i.project}`}
                                            {i.invited_by && `, invited by ${i.invited_by}`}. Link works until {formatDate(i.expires_at)}.
                                        </p>
                                    </div>
                                    <div className="ml-13 flex gap-2 sm:ml-0">
                                        <Button variant="outline" size="sm" onClick={() => resend(i)} disabled={busy === i.id}>
                                            {busy === i.id ? <LoaderCircle className="animate-spin" /> : <RotateCw />}
                                            Send again
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setRevoking(i)}
                                            disabled={busy === i.id}
                                            aria-label={`Cancel invitation to ${i.email}`}
                                        >
                                            <X /> Cancel
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <section aria-labelledby="members-title" className="space-y-3">
                    <h2 id="members-title" className="text-lg font-semibold tracking-tight">
                        Members <span className="text-muted-foreground tabular font-normal">{members.length}</span>
                    </h2>
                    <ul className="bg-card divide-y rounded-lg border">
                        {members.map((m) => (
                            <li key={m.id} className="flex items-center gap-4 px-5 py-3.5">
                                <span className="bg-muted flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                                    {getInitials(m.name)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">
                                        {m.name}
                                        {m.id === auth.user.id && <span className="text-muted-foreground font-normal"> (you)</span>}
                                    </p>
                                    <p className="text-muted-foreground truncate text-xs">{m.email}</p>
                                </div>
                                <span
                                    className={cn(
                                        'rounded-full px-2.5 py-0.5 text-xs font-medium',
                                        m.role === 'client' ? 'bg-muted text-muted-foreground' : 'bg-brand-soft text-primary',
                                    )}
                                >
                                    {roleLabel(m.role)}
                                </span>
                                <span className="text-muted-foreground hidden w-28 text-right text-xs sm:block">
                                    {m.joined_at && `Joined ${timeAgo(m.joined_at)}`}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </PageContainer>

            {canInvite && (
                <InviteDialog open={inviting} onOpenChange={setInviting} projects={projects} initialProject={params.get('project') ?? 'none'} />
            )}
            <ConfirmDialog
                open={revoking !== null}
                onOpenChange={(open) => !open && setRevoking(null)}
                title="Cancel this invitation?"
                description={`The link sent to ${revoking?.email} will stop working. You can invite them again later.`}
                confirmLabel="Cancel invitation"
                cancelLabel="Keep it"
                destructive
                processing={busy === revoking?.id}
                onConfirm={revoke}
            />
        </AppLayout>
    );
}
