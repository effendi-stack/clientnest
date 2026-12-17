import { formatMoney } from '@/lib/format';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface RevenueMonth {
    month: string; // YYYY-MM
    paid: number; // cents
    awaiting: number; // cents
}

const monthShort = new Intl.DateTimeFormat('en-GB', { month: 'short' });
const monthLong = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const toDate = (month: string) => new Date(`${month}-01T00:00:00`);
const compact = (cents: number) => (cents === 0 ? 'RM 0' : `RM ${Math.round(cents / 100000)}k`);

const series = [
    { key: 'paid', label: 'Paid', color: 'var(--chart-1)' },
    { key: 'awaiting', label: 'Waiting for payment', color: 'var(--chart-2)' },
] as const;

function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        const query = window.matchMedia('(prefers-reduced-motion: reduce)');
        setReduced(query.matches);
        const onChange = () => setReduced(query.matches);
        query.addEventListener('change', onChange);
        return () => query.removeEventListener('change', onChange);
    }, []);
    return reduced;
}

// A stacked segment with a rounded top only when it is the top of its stack.
// The card-coloured stroke gives the 2px gap between paid and waiting.
function Segment(props: { x?: number; y?: number; width?: number; height?: number; fill?: string; top?: boolean }) {
    const { x = 0, y = 0, width = 0, height = 0, fill, top } = props;
    if (height <= 0) return null;
    const r = top ? Math.min(4, height) : 0;
    const d = `M${x},${y + height} V${y + r} Q${x},${y} ${x + r},${y} H${x + width - r} Q${x + width},${y} ${x + width},${y + r} V${y + height} Z`;
    return <path d={d} fill={fill} stroke="var(--card)" strokeWidth={2} />;
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { payload: RevenueMonth }[]; label?: string | number }) {
    if (!active || !payload?.length) return null;
    const row = payload[0].payload;
    return (
        <div className="bg-popover text-popover-foreground min-w-48 rounded-md border px-3 py-2.5 text-sm shadow-lg">
            <p className="font-medium">{monthLong.format(toDate(String(label)))}</p>
            <dl className="mt-1.5 space-y-1">
                {series.map((s) => (
                    <div key={s.key} className="flex items-center gap-2">
                        <span className="size-2.5 rounded-[3px]" style={{ background: s.color }} />
                        <dt className="text-muted-foreground flex-1">{s.label}</dt>
                        <dd className="tabular font-medium">{formatMoney(row[s.key])}</dd>
                    </div>
                ))}
                <div className="flex justify-between border-t pt-1">
                    <dt className="text-muted-foreground">Invoiced</dt>
                    <dd className="tabular font-medium">{formatMoney(row.paid + row.awaiting)}</dd>
                </div>
            </dl>
        </div>
    );
}

export function RevenueChart({ data }: { data: RevenueMonth[] }) {
    const reduced = usePrefersReducedMotion();
    const paid = data.reduce((sum, m) => sum + m.paid, 0);
    const awaiting = data.reduce((sum, m) => sum + m.awaiting, 0);

    return (
        <section aria-labelledby="revenue-title" className="bg-card flex flex-col rounded-lg border p-5">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div>
                    <h2 id="revenue-title" className="text-muted-foreground text-sm">
                        Invoiced in the last 6 months
                    </h2>
                    <p className="tabular mt-1 text-2xl font-semibold tracking-tight">{formatMoney(paid + awaiting)}</p>
                </div>
                <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    {series.map((s) => (
                        <li key={s.key} className="flex items-center gap-2">
                            <span aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: s.color }} />
                            <span className="text-muted-foreground">{s.label}</span>
                            <span className="tabular font-medium">{formatMoney(s.key === 'paid' ? paid : awaiting)}</span>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="mt-4 h-56" aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart accessibilityLayer={false} data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="28%">
                        <CartesianGrid vertical={false} stroke="var(--border)" />
                        <XAxis
                            dataKey="month"
                            tickFormatter={(m: string) => monthShort.format(toDate(m))}
                            tickLine={false}
                            axisLine={{ stroke: 'var(--border)' }}
                            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                        />
                        <YAxis
                            tickFormatter={compact}
                            tickLine={false}
                            axisLine={false}
                            width={64}
                            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                        />
                        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'var(--muted)', opacity: 0.6 }} />
                        <Bar
                            dataKey="paid"
                            stackId="invoiced"
                            fill="var(--chart-1)"
                            isAnimationActive={!reduced}
                            shape={(p: unknown) => {
                                const props = p as Parameters<typeof Segment>[0] & { payload: RevenueMonth };
                                return <Segment {...props} top={props.payload.awaiting === 0} />;
                            }}
                        />
                        <Bar
                            dataKey="awaiting"
                            stackId="invoiced"
                            fill="var(--chart-2)"
                            isAnimationActive={!reduced}
                            shape={(p: unknown) => <Segment {...(p as Parameters<typeof Segment>[0])} top />}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            {/* sr-only goes on a wrapper: browsers ignore a 1px width on a table itself. */}
            <div className="sr-only">
                <table>
                    <caption>Money invoiced each month, paid and waiting for payment</caption>
                    <thead>
                        <tr>
                            <th scope="col">Month</th>
                            <th scope="col">Paid</th>
                            <th scope="col">Waiting for payment</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((m) => (
                            <tr key={m.month}>
                                <th scope="row">{monthLong.format(toDate(m.month))}</th>
                                <td>{formatMoney(m.paid)}</td>
                                <td>{formatMoney(m.awaiting)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
