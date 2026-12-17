// The sign-in illustration: a client's homepage under review, with feedback pins and an approval stamp.
// Decorative, so it is hidden from screen readers.

// Pins sit on real features of the rendered homepage: the logo, the headline and the hero photo.
const pins = [
    { n: 1, top: '9.5%', left: '9%', delay: '200ms' },
    { n: 2, top: '36%', left: '30%', delay: '450ms' },
    { n: 3, top: '52%', left: '74%', delay: '700ms' },
];

export function ProofSheet() {
    return (
        <div aria-hidden="true" className="relative w-full max-w-[540px]">
            <div className="bg-card relative rotate-[-1.5deg] rounded-md p-3 shadow-[0_1px_0_rgba(26,29,51,0.06),0_24px_48px_-24px_rgba(26,29,51,0.45)]">
                <div className="text-muted-foreground mb-2 flex items-center justify-between px-1 text-[11px]">
                    <span>Kopi Hartal, homepage v1</span>
                    <span className="tabular">1440 × 900</span>
                </div>

                <div className="relative aspect-[16/10] overflow-hidden rounded-sm border bg-white">
                    <img src="/images/sign-in-proof.jpg" alt="" className="block h-full w-full object-cover" />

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
                        className="bg-card text-card-foreground animate-pin absolute top-[13%] left-[13%] w-44 rounded-md border p-2.5 text-[11px] leading-snug shadow-lg"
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
