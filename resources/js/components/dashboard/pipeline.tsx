import { statusLabel, type ProjectStatus } from '@/components/status-badge';
import { Link } from '@inertiajs/react';

export interface PipelineStage {
    status: ProjectStatus;
    count: number;
}

/** Projects at each stage, as one horizontal bar per stage. */
export function Pipeline({ stages }: { stages: PipelineStage[] }) {
    const max = Math.max(1, ...stages.map((s) => s.count));

    return (
        <section aria-labelledby="pipeline-title" className="bg-card rounded-lg border p-5">
            <div className="flex items-baseline justify-between">
                <h2 id="pipeline-title" className="text-muted-foreground text-sm">
                    Projects by stage
                </h2>
                <Link
                    href={route('projects.index')}
                    className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 hover:underline"
                >
                    View all
                </Link>
            </div>
            <dl className="mt-4 space-y-3">
                {stages.map((s) => (
                    <div key={s.status} className="grid grid-cols-[88px_minmax(0,1fr)_2ch] items-center gap-3 text-sm">
                        <dt className="text-muted-foreground">{statusLabel(s.status)}</dt>
                        <div className="bg-muted h-2 overflow-hidden rounded-full" aria-hidden="true">
                            <div
                                className="bg-chart-1 animate-grow-x h-full origin-left rounded-full"
                                style={{ width: `${(s.count / max) * 100}%` }}
                            />
                        </div>
                        <dd className="tabular text-right font-medium">{s.count}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
