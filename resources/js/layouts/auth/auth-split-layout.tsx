import AppLogo from '@/components/app-logo';
import { ProofSheet } from '@/components/proof-sheet';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { CircleCheck, MessageSquare, ReceiptText } from 'lucide-react';

const highlights = [
    { icon: MessageSquare, text: 'Feedback pinned to the exact spot on each version' },
    { icon: CircleCheck, text: 'Approvals in one click, with a full history' },
    { icon: ReceiptText, text: 'Invoices clients can pay online by card' },
];

interface AuthLayoutProps {
    children: React.ReactNode;
    title?: string;
    description?: string;
}

export default function AuthSplitLayout({ children, title, description }: AuthLayoutProps) {
    const { name } = usePage<SharedData>().props;

    return (
        <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="bg-card flex flex-col px-6 py-8 sm:px-12">
                <Link href={route('home')} className="self-start" aria-label={`${name} home`}>
                    <AppLogo />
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

            <div className="bg-ink text-ink-foreground relative hidden items-center justify-center overflow-hidden p-12 lg:flex">
                <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'radial-gradient(60% 50% at 75% 15%, rgb(67 82 212 / 0.55), transparent 70%), radial-gradient(40% 40% at 10% 95%, rgb(67 82 212 / 0.25), transparent 70%)',
                    }}
                />
                <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-60"
                    style={{
                        backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.09) 1px, transparent 1px)',
                        backgroundSize: '22px 22px',
                    }}
                />
                <div className="relative flex w-full max-w-[560px] flex-col items-center gap-14">
                    <ProofSheet />
                    <div className="w-full max-w-[440px]">
                        <p className="text-2xl leading-tight font-semibold tracking-tight text-balance">
                            Clients point at the work, not at long email threads.
                        </p>
                        <ul className="mt-5 space-y-2.5 text-sm text-white/75">
                            {highlights.map(({ icon: Icon, text }) => (
                                <li key={text} className="flex items-center gap-3">
                                    <span className="flex size-7 items-center justify-center rounded-md bg-white/10">
                                        <Icon className="size-4 text-white" aria-hidden="true" />
                                    </span>
                                    {text}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
