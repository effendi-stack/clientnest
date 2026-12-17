import AppLogo from '@/components/app-logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface Props {
    demo: boolean;
    sourceUrl: string;
    authorUrl: string;
}

const steps = [
    {
        title: 'Upload a version',
        body: 'Drop in a mock-up, a deck or a PDF. Every upload becomes a numbered version, so nobody reviews last week’s file by mistake. The client gets an email the moment it’s ready.',
        image: '/images/screens/project.jpg',
        alt: 'A project page with its designs, each showing the latest version and review status',
    },
    {
        title: 'The client points at what to change',
        body: 'Clients click on the design to drop a pin and type their note right there. Replies, resolved threads and who’s looking at the page right now all update live, without a refresh.',
        image: '/images/screens/review.jpg',
        alt: 'The review screen: a coffee shop homepage with a numbered red pin, the comment thread beside it, and Approve and Request changes buttons',
    },
    {
        title: 'Approve, then bill',
        body: 'An approval is one click and stays on the record with the date and the version. When the work is signed off, send an invoice the client can pay by card.',
        image: '/images/screens/invoice.jpg',
        alt: 'A paid invoice with line items, SST and a green Paid stamp',
    },
];

const built = [
    [
        'Laravel 12 and PostgreSQL',
        'Every workspace’s data is kept apart at the query level, so one agency can never load another’s projects, files or invoices.',
    ],
    ['React, TypeScript and Inertia', 'One codebase for the whole app, with server-side routing and typed props from controller to component.'],
    ['Laravel Reverb websockets', 'Comments, decisions and “also viewing” presence arrive live in every open browser.'],
    ['Stripe Checkout', 'Card payments confirmed by signed webhooks. Money is stored in sen as whole numbers, and invoice numbers have no gaps.'],
    [
        'Tested',
        'Over a hundred Pest tests, Playwright browser tests (including two people on one design), and axe accessibility checks in light and dark mode, all run on every push.',
    ],
];

function Shot({ src, alt, className, eager }: { src: string; alt: string; className?: string; eager?: boolean }) {
    return (
        <div className={cn('bg-card overflow-hidden rounded-lg border shadow-[0_30px_60px_-30px_rgba(23,26,46,0.45)]', className)}>
            <img src={src} alt={alt} width={1440} height={900} loading={eager ? 'eager' : 'lazy'} className="block h-auto w-full" />
        </div>
    );
}

/** The 20-second walkthrough. Plays on its own unless the visitor has asked for less motion. */
function HeroVideo() {
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    return (
        <figure className="bg-card overflow-hidden rounded-lg border shadow-[0_30px_60px_-30px_rgba(23,26,46,0.45)] ring-1 ring-white/10">
            <video
                src="/videos/clientnest-demo.mp4"
                poster="/images/screens/review.jpg"
                width={1280}
                height={800}
                muted
                loop
                playsInline
                autoPlay={!reduceMotion}
                controls={reduceMotion}
                preload="metadata"
                aria-label="A client opens a homepage design, compares it with the first version, pins a comment on the coffee bag photo and approves it"
                className="block h-auto w-full"
            />
        </figure>
    );
}

function DemoButtons({ demo, dark }: { demo: boolean; dark?: boolean }) {
    const [signingIn, setSigningIn] = useState<string | null>(null);

    if (!demo) {
        return (
            <Button asChild size="lg" className={dark ? 'text-ink bg-white hover:bg-white/90' : undefined}>
                <Link href={route('login')}>Log in</Link>
            </Button>
        );
    }

    const signIn = (as: 'agency' | 'client') =>
        router.post(route('demo', as), {}, { onStart: () => setSigningIn(as), onFinish: () => setSigningIn(null) });

    return (
        <div className="flex flex-wrap gap-3">
            <Button
                size="lg"
                onClick={() => signIn('agency')}
                disabled={signingIn !== null}
                className={dark ? 'text-ink bg-white hover:bg-white/90' : undefined}
            >
                {signingIn === 'agency' && <LoaderCircle className="animate-spin" />}
                Try it as the agency
            </Button>
            <Button
                size="lg"
                variant="outline"
                onClick={() => signIn('client')}
                disabled={signingIn !== null}
                className={dark ? 'border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white' : undefined}
            >
                {signingIn === 'client' && <LoaderCircle className="animate-spin" />}
                Try it as the client
            </Button>
        </div>
    );
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
    return (
        <section aria-labelledby={id} className="mx-auto w-full max-w-6xl px-6 py-20 sm:px-10 sm:py-28">
            <div className="max-w-2xl">
                <h2 id={id} className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
                    {title}
                </h2>
                {intro && <p className="text-muted-foreground mt-4 text-lg text-pretty">{intro}</p>}
            </div>
            {children}
        </section>
    );
}

export default function Landing({ demo, sourceUrl, authorUrl }: Props) {
    return (
        <div className="bg-background text-foreground min-h-dvh">
            <Head title="Feedback, approvals and invoices for design agencies" />

            <header className="bg-ink text-ink-foreground relative overflow-hidden">
                <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                        backgroundImage:
                            'radial-gradient(50% 60% at 80% 10%, rgb(67 82 212 / 0.55), transparent 70%), radial-gradient(35% 45% at 5% 100%, rgb(67 82 212 / 0.25), transparent 70%)',
                    }}
                />
                <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-60"
                    style={{ backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.09) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
                />

                <nav aria-label="Main" className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6 sm:px-10">
                    <Link href={route('home')}>
                        <AppLogo inverse />
                        <span className="sr-only"> home</span>
                    </Link>
                    <div className="flex items-center gap-1 text-sm">
                        <a href={sourceUrl} className="rounded-md px-3 py-2 text-white/75 hover:text-white">
                            Source code
                        </a>
                        <Link href={route('login')} className="rounded-md px-3 py-2 text-white/75 hover:text-white">
                            Log in
                        </Link>
                    </div>
                </nav>

                <div className="relative mx-auto grid w-full max-w-6xl gap-14 px-6 pt-10 pb-0 sm:px-10 sm:pt-16">
                    <div className="max-w-3xl">
                        <h1 className="text-[40px] leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-6xl">
                            Clients point at the work, not at long email threads.
                        </h1>
                        <p className="mt-6 max-w-2xl text-lg text-pretty text-white/75 sm:text-xl">
                            ClientNest is a client portal for design agencies. Share each version of a design, let clients pin feedback on the exact
                            spot, get a clear yes, then send an invoice they can pay by card.
                        </p>
                        <div className="mt-9">
                            <DemoButtons demo={demo} dark />
                            {demo && (
                                <p className="mt-4 text-sm text-white/60">
                                    No sign-up. You’ll be signed in to a sample studio. The demo resets every night.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="relative -mb-24 sm:-mb-40">
                        <HeroVideo />
                    </div>
                </div>
            </header>

            <main className="pt-24 sm:pt-40">
                <Section id="how-title" title="How a project moves through ClientNest">
                    <ol className="mt-16 grid gap-20 sm:gap-28">
                        {steps.map((step, i) => (
                            <li key={step.title} className="grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
                                <div className={cn('max-w-md', i % 2 === 1 && 'lg:order-2')}>
                                    <p className="text-primary tabular text-sm font-semibold">Step {i + 1}</p>
                                    <h3 className="mt-2 text-2xl font-semibold tracking-tight">{step.title}</h3>
                                    <p className="text-muted-foreground mt-3 text-[17px] leading-relaxed text-pretty">{step.body}</p>
                                </div>
                                <Shot src={step.image} alt={step.alt} />
                            </li>
                        ))}
                    </ol>
                </Section>

                <div className="bg-card border-y">
                    <Section
                        id="glance-title"
                        title="Everything in flight, on one screen"
                        intro="The dashboard shows what’s waiting on clients, what’s due, what’s been invoiced and how long clients take to reply."
                    >
                        <div className="mt-12 grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_240px]">
                            <Shot
                                src="/images/screens/dashboard.jpg"
                                alt="The agency dashboard: active projects, money invoiced over six months, average client reply time and projects by stage"
                            />
                            <figure className="mx-auto w-full max-w-[240px]">
                                <div className="bg-ink rounded-[2rem] p-2 shadow-[0_30px_60px_-30px_rgba(23,26,46,0.6)]">
                                    <img
                                        src="/images/screens/review-phone.jpg"
                                        alt="The same review screen on a phone"
                                        width={390}
                                        height={844}
                                        loading="lazy"
                                        className="block h-auto w-full rounded-[1.6rem]"
                                    />
                                </div>
                                <figcaption className="text-muted-foreground mt-4 text-center text-sm">
                                    Clients can review from their phone.
                                </figcaption>
                            </figure>
                        </div>
                    </Section>
                </div>

                <Section
                    id="built-title"
                    title="How it’s built"
                    intro="A portfolio project, built the way I’d build it for a real agency. The code is open."
                >
                    <dl className="mt-12 grid gap-x-12 gap-y-10 sm:grid-cols-2">
                        {built.map(([term, detail]) => (
                            <div key={term} className="border-t pt-5">
                                <dt className="font-semibold">{term}</dt>
                                <dd className="text-muted-foreground mt-2 leading-relaxed text-pretty">{detail}</dd>
                            </div>
                        ))}
                    </dl>
                    <div className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-4">
                        <DemoButtons demo={demo} />
                        <a href={sourceUrl} className="text-primary font-medium underline-offset-4 hover:underline">
                            Read the source on GitHub
                        </a>
                    </div>
                </Section>
            </main>

            <footer className="border-t">
                <div className="text-muted-foreground mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm sm:px-10">
                    <p>
                        Built by{' '}
                        <a href={authorUrl} className="text-foreground font-medium underline-offset-4 hover:underline">
                            Effendi
                        </a>
                        . Sample brands are made up; photos from Unsplash.
                    </p>
                    <a href={sourceUrl} className="hover:text-foreground">
                        Source code
                    </a>
                </div>
            </footer>
        </div>
    );
}
