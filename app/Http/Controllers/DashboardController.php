<?php

namespace App\Http\Controllers;

use App\Enums\InvoiceStatus;
use App\Enums\ProjectStatus;
use App\Http\Resources\ProjectResource;
use App\Models\Activity;
use App\Models\Client;
use App\Models\DeliverableVersion;
use App\Models\Invoice;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $visible = fn () => Project::query()->visibleTo($user);

        $countsByStatus = $visible()->toBase()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $active = array_map(fn (ProjectStatus $s) => $s->value, ProjectStatus::active());

        return Inertia::render('dashboard', [
            'stats' => [
                'active' => (int) $countsByStatus->only($active)->sum(),
                'review' => (int) ($countsByStatus[ProjectStatus::Review->value] ?? 0),
                'due_soon' => $visible()->whereIn('status', $active)
                    ->whereBetween('due_date', [today(), today()->addDays(14)])->count(),
                'overdue' => $visible()->whereIn('status', $active)->where('due_date', '<', today())->count(),
                'budget_cents' => (int) $visible()->whereIn('status', $active)->sum('budget_cents'),
            ],
            'upcoming' => ProjectResource::collection(
                $visible()->with('client')->whereIn('status', $active)
                    ->orderByRaw('due_date is null, due_date asc')->limit(5)->get()
            )->resolve(),
            'canCreate' => $user->can('create', Project::class),
            'clients' => fn () => $user->can('create', Project::class) ? Client::orderBy('name')->get(['id', 'name']) : [],
            'hasProjects' => $countsByStatus->sum() > 0,
            'pipeline' => array_map(fn (ProjectStatus $s) => [
                'status' => $s->value,
                'count' => (int) ($countsByStatus[$s->value] ?? 0),
            ], ProjectStatus::cases()),
            // The heavier queries load just after the page paints, behind a skeleton.
            'revenue' => Inertia::defer(fn () => $user->currentRole()?->isStaff() ? $this->revenue() : null, 'insights'),
            'replyTime' => Inertia::defer(fn () => $this->replyTime($user), 'insights'),
            'activity' => fn () => Activity::visibleTo($user)->with('user:id,name')->latest()->latest('id')->limit(12)->get()->map->toFeedItem(),
        ]);
    }

    /**
     * Money invoiced in each of the last six months (by issue date), split into what has been
     * paid and what is still waiting. Drafts and voided invoices are not counted.
     *
     * @return list<array{month: string, paid: int, awaiting: int}>
     */
    private function revenue(): array
    {
        $start = now()->startOfMonth()->subMonths(5);
        $months = collect(range(0, 5))->mapWithKeys(fn ($i) => [
            $start->copy()->addMonths($i)->format('Y-m') => ['month' => $start->copy()->addMonths($i)->format('Y-m'), 'paid' => 0, 'awaiting' => 0],
        ])->all();

        Invoice::query()
            ->whereIn('status', [InvoiceStatus::Sent, InvoiceStatus::Paid])
            ->where('issue_date', '>=', $start)
            ->get(['issue_date', 'status', 'total_cents'])
            ->each(function (Invoice $invoice) use (&$months) {
                $key = $invoice->issue_date->format('Y-m');
                $months[$key][$invoice->status === InvoiceStatus::Paid ? 'paid' : 'awaiting'] += $invoice->total_cents;
            });

        return array_values($months);
    }

    /**
     * How long clients take to approve or ask for changes after a version goes up,
     * over decisions in the last 90 days on projects this user can see.
     *
     * @return array{hours: float|null, decisions: int}
     */
    private function replyTime(User $user): array
    {
        $decisions = Activity::visibleTo($user)
            ->whereIn('action', ['deliverable.approved', 'deliverable.changes_requested'])
            ->where('created_at', '>=', now()->subDays(90))
            ->get(['subject_id', 'meta', 'created_at']);

        $uploaded = DeliverableVersion::query()
            ->whereIn('deliverable_id', $decisions->pluck('subject_id')->unique())
            ->get(['deliverable_id', 'number', 'created_at'])
            ->keyBy(fn (DeliverableVersion $v) => "{$v->deliverable_id}:{$v->number}");

        $hours = $decisions
            ->map(fn (Activity $a) => ($v = $uploaded["{$a->subject_id}:".($a->meta['version'] ?? '')] ?? null)
                ? $v->created_at->diffInMinutes($a->created_at) / 60
                : null)
            ->filter(fn ($h) => $h !== null && $h >= 0);

        return ['hours' => $hours->isEmpty() ? null : round($hours->avg(), 1), 'decisions' => $hours->count()];
    }
}
