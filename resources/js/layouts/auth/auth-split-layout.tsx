import AppLogoIcon from '@/components/app-logo-icon';
import { ProofSheet } from '@/components/proof-sheet';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';

interface AuthLayoutProps {
    children: React.ReactNode;
    title?: string;
    description?: string;
}

export default function AuthSplitLayout({ children, title, description }: AuthLayoutProps) {
    const { name } = usePage<SharedData>().props;

    return (
        <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="flex flex-col px-6 py-8 sm:px-12">
                <Link href={route('home')} className="flex items-center gap-2 self-start text-[15px] font-semibold tracking-tight">
                    <AppLogoIcon className="text-foreground size-7 fill-current" />
                    {name}
                </Link>

                <div className="mx-auto flex w-full max-w-[360px] flex-1 flex-col justify-center py-12">
                    <div className="mb-8 space-y-2">
                        <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
                        <p className="text-muted-foreground text-[15px] text-pretty">{description}</p>
                    </div>
                    {children}
                </div>

                <p className="text-muted-foreground text-xs">Feedback, approvals and invoices for agency projects, all in one place.</p>
            </div>

            <div className="bg-muted relative hidden items-center justify-center overflow-hidden border-l p-12 lg:flex">
                <div
                    className="absolute inset-0 opacity-[0.5] dark:opacity-[0.25]"
                    style={{
                        backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)',
                        backgroundSize: '20px 20px',
                    }}
                />
                <div className="relative flex w-full max-w-[460px] flex-col items-center gap-14">
                    <ProofSheet />
                    <div className="w-full max-w-[400px] space-y-1.5">
                        <p className="text-lg font-semibold tracking-tight">Clients point at the work, not at long email threads.</p>
                        <p className="text-muted-foreground text-sm">
                            They pin a comment where they want a change, then approve each version in one click.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
