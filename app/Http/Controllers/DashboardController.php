<?php

namespace App\Http\Controllers;

use App\Enums\ProjectStatus;
use App\Http\Resources\ProjectResource;
use App\Models\Activity;
use App\Models\Client;
use App\Models\Project;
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
            'activity' => fn () => Activity::visibleTo($user)->with('user:id,name')->latest()->latest('id')->limit(12)->get()->map->toFeedItem(),
        ]);
    }
}
