// The sign-in illustration: a client's homepage proof with feedback pins and an approval stamp.
// Built from markup so it stays crisp, themable and accessible (decorative, hidden from screen readers).

const pins = [
    { n: 1, top: '18%', left: '72%', delay: '200ms' },
    { n: 2, top: '47%', left: '22%', delay: '450ms' },
    { n: 3, top: '74%', left: '61%', delay: '700ms' },
];

export function ProofSheet() {
    return (
        <div aria-hidden="true" className="relative w-full max-w-[420px]">
            <div className="bg-card relative rotate-[-1.5deg] rounded-md p-3 shadow-[0_1px_0_rgba(26,29,51,0.06),0_24px_48px_-24px_rgba(26,29,51,0.45)]">
                <div className="text-muted-foreground mb-2 flex items-center justify-between px-1 text-[11px]">
                    <span>Homepage — v3.png</span>
                    <span className="tabular">1440 × 900</span>
                </div>

                <div className="bg-background relative aspect-[4/3.4] overflow-hidden rounded-sm border">
                    <div className="flex items-center justify-between border-b px-4 py-3">
                        <div className="bg-foreground/80 h-2.5 w-16 rounded-full" />
                        <div className="flex gap-3">
                            <div className="bg-foreground/20 h-2 w-8 rounded-full" />
                            <div className="bg-foreground/20 h-2 w-8 rounded-full" />
                            <div className="bg-foreground/20 h-2 w-8 rounded-full" />
                        </div>
                    </div>
                    <div className="grid grid-cols-5 gap-4 p-5">
                        <div className="col-span-3 space-y-2.5 pt-2">
                            <div className="bg-foreground/85 h-4 w-11/12 rounded-sm" />
                            <div className="bg-foreground/85 h-4 w-8/12 rounded-sm" />
                            <div className="bg-foreground/15 mt-4 h-2 w-full rounded-full" />
                            <div className="bg-foreground/15 h-2 w-10/12 rounded-full" />
                            <div className="bg-foreground mt-5 h-7 w-24 rounded-sm" />
                        </div>
                        <div className="bg-muted col-span-2 aspect-square rounded-sm" />
                    </div>
                    <div className="grid grid-cols-3 gap-3 px-5">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="space-y-1.5 rounded-sm border p-2.5">
                                <div className="bg-foreground/25 size-4 rounded-full" />
                                <div className="bg-foreground/15 h-1.5 w-full rounded-full" />
                                <div className="bg-foreground/15 h-1.5 w-7/12 rounded-full" />
                            </div>
                        ))}
                    </div>

                    {pins.map((pin) => (
                        <span
                            key={pin.n}
                            className="bg-markup text-markup-foreground animate-pin absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full rounded-bl-none text-[11px] font-semibold ring-2 ring-white"
                            style={{ top: pin.top, left: pin.left, animationDelay: pin.delay }}
                        >
                            {pin.n}
                        </span>
                    ))}

                    <div
                        className="bg-card animate-pin absolute top-[25%] left-[44%] w-44 rounded-md border p-2.5 text-[11px] leading-snug shadow-lg"
                        style={{ animationDelay: '850ms' }}
                    >
                        <p className="font-medium">Aisyah, client</p>
                        <p className="text-muted-foreground mt-0.5">Can the logo be a little larger here?</p>
                    </div>
                </div>
            </div>

            <div className="animate-stamp border-approved text-approved absolute -right-3 -bottom-5 rotate-[-9deg] rounded-md border-[3px] px-4 py-1.5 text-center">
                <p className="text-lg leading-none font-bold tracking-wide">Approved</p>
                <p className="tabular mt-1 text-[10px] font-medium">17 Dec 2026</p>
            </div>
        </div>
    );
}
