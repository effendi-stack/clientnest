import { Head, Link, router, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { type FormEventHandler } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

interface Props {
    token: string;
    state: 'pending' | 'expired' | 'used' | 'invalid';
    invitation: { email: string; workspace: string; inviter: string | null; role: string; project: string | null } | null;
    signedInAs: string | null;
    accountExists: boolean;
}

function NewAccountForm({ token, email }: { token: string; email: string }) {
    const { data, setData, post, processing, errors, reset } = useForm({ name: '', password: '', password_confirmation: '' });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('invitations.register', token), { onFinish: () => reset('password', 'password_confirmation') });
    };

    return (
        <form className="grid gap-6" onSubmit={submit}>
            <div className="grid gap-2">
                <Label htmlFor="email">Email address</Label>
                <Input id="email" type="email" value={email} readOnly className="bg-muted text-muted-foreground" />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="name">Your name</Label>
                <Input
                    id="name"
                    autoFocus
                    autoComplete="name"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    disabled={processing}
                    placeholder="Full name"
                />
                <InputError message={errors.name} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="password">Choose a password</Label>
                <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    disabled={processing}
                />
                <InputError message={errors.password} />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="password_confirmation">Confirm password</Label>
                <Input
                    id="password_confirmation"
                    type="password"
                    autoComplete="new-password"
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    disabled={processing}
                />
                <InputError message={errors.password_confirmation} />
            </div>
            <Button type="submit" className="w-full" disabled={processing}>
                {processing && <LoaderCircle className="animate-spin" />}
                Create account and join
            </Button>
        </form>
    );
}

export default function InvitationPage({ token, state, invitation, signedInAs, accountExists }: Props) {
    const accept = useForm({});

    if (state !== 'pending' || !invitation) {
        const copy = {
            expired: ['This invitation has expired', 'Invitation links work for 7 days. Ask the person who invited you to send a new one.'],
            used: ['This invitation was already used', 'Log in with the account that accepted it.'],
            invalid: [
                'This invitation link doesn’t work',
                'It may have been cancelled, or replaced by a newer invitation. Check your email for the latest link.',
            ],
            pending: ['', ''],
        }[state];

        return (
            <AuthLayout title={copy[0]} description={copy[1]}>
                <Head title="Invitation" />
                <Button asChild className="w-full">
                    <Link href={route('home')}>{signedInAs ? 'Go to dashboard' : 'Go to log in'}</Link>
                </Button>
            </AuthLayout>
        );
    }

    const what = invitation.project ? `review “${invitation.project}”` : `join as ${invitation.role.toLowerCase()}`;
    const title = `Join ${invitation.workspace}`;
    const description = `${invitation.inviter ?? invitation.workspace} invited you to ${what} on ClientNest.`;
    const wrongAccount = signedInAs !== null && signedInAs.toLowerCase() !== invitation.email.toLowerCase();

    return (
        <AuthLayout title={title} description={description}>
            <Head title={title} />
            {signedInAs && !wrongAccount && (
                <div className="grid gap-4">
                    <p className="text-muted-foreground text-sm">
                        You’re signed in as <span className="text-foreground font-medium">{signedInAs}</span>.
                    </p>
                    <Button className="w-full" disabled={accept.processing} onClick={() => accept.post(route('invitations.accept', token))}>
                        {accept.processing && <LoaderCircle className="animate-spin" />}
                        Accept invitation
                    </Button>
                </div>
            )}

            {wrongAccount && (
                <div className="grid gap-4">
                    <p className="text-sm">
                        This invitation is for <span className="font-medium">{invitation.email}</span>, but you’re signed in as{' '}
                        <span className="font-medium">{signedInAs}</span>.
                    </p>
                    <Button variant="outline" className="w-full" onClick={() => router.post(route('logout'))}>
                        Log out, then open the link again
                    </Button>
                </div>
            )}

            {!signedInAs && accountExists && (
                <div className="grid gap-4">
                    <p className="text-muted-foreground text-sm">
                        You already have an account with <span className="text-foreground font-medium">{invitation.email}</span>. Log in and we’ll
                        bring you straight back here.
                    </p>
                    <Button asChild className="w-full">
                        <Link href={route('login')}>Log in to accept</Link>
                    </Button>
                </div>
            )}

            {!signedInAs && !accountExists && <NewAccountForm token={token} email={invitation.email} />}
        </AuthLayout>
    );
}
