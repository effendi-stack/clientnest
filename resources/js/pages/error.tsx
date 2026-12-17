import AppLogo from '@/components/app-logo';
import { Button } from '@/components/ui/button';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

const messages: Record<number, { title: string; description: string }> = {
    403: {
        title: 'You don’t have access to this',
        description: 'It belongs to another project or workspace. Ask an admin to add you, or switch workspace from the sidebar.',
    },
    404: {
        title: 'We couldn’t find that page',
        description: 'The link may be old, or the page was moved or deleted.',
    },
    500: {
        title: 'Something went wrong on our side',
        description: 'Nothing you did caused this. Try again in a moment.',
    },
    503: {
        title: 'ClientNest is being updated',
        description: 'We’ll be back in a few minutes.',
    },
};

export default function ErrorPage({ status }: { status: number }) {
    const { title, description } = messages[status] ?? messages[500];

    return (
        <div className="bg-background flex min-h-dvh flex-col px-6 py-8 sm:px-12">
            <Head title={title} />
            <Link href={route('home')} className="self-start">
                <AppLogo />
                <span className="sr-only"> home</span>
            </Link>

            <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center py-16 text-center">
                {/* A blank proof with a single pin: the review room, with nothing to review. */}
                <div aria-hidden="true" className="relative mb-10">
                    <div className="bg-card w-56 rotate-[-2deg] rounded-md border p-3 shadow-[0_24px_48px_-24px_rgba(26,29,51,0.45)]">
                        <div className="bg-muted flex aspect-[4/3] items-center justify-center rounded-sm">
                            <span className="tabular text-muted-foreground/80 text-6xl font-bold tracking-tight">{status}</span>
                        </div>
                        <div className="mt-2.5 space-y-1.5 px-0.5">
                            <div className="bg-foreground/15 h-1.5 w-2/3 rounded-full" />
                            <div className="bg-foreground/10 h-1.5 w-1/3 rounded-full" />
                        </div>
                    </div>
                    <span className="bg-markup text-markup-foreground animate-pin absolute top-6 -right-3 flex size-8 items-center justify-center rounded-full rounded-bl-none text-sm font-semibold ring-4 ring-[var(--background)]">
                        ?
                    </span>
                </div>

                <p className="text-muted-foreground tabular text-sm font-medium">Error {status}</p>
                <h1 className="mt-2 text-[28px] leading-tight font-semibold tracking-tight text-balance">{title}</h1>
                <p className="text-muted-foreground mt-3 text-[15px] text-pretty">{description}</p>

                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Button variant="outline" onClick={() => window.history.back()}>
                        <ArrowLeft /> Go back
                    </Button>
                    <Button asChild>
                        <Link href={route('home')}>Go to dashboard</Link>
                    </Button>
                </div>
            </main>
        </div>
    );
}
