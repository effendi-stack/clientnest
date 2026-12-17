<?php

namespace App\Http\Controllers;

use App\Enums\ProjectStatus;
use App\Enums\WorkspaceRole;
use App\Http\Controllers\DeliverableController as Deliverables;
use App\Http\Requests\Projects\ProjectRequest;
use App\Http\Resources\ProjectResource;
use App\Models\Activity;
use App\Models\Client;
use App\Models\Deliverable;
use App\Models\DeliverableVersion;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Project::class);

        $projects = Project::query()
            ->visibleTo($request->user())
            ->with('client')
            ->withCount('members')
            ->orderByRaw('due_date is null, due_date asc')
            ->get();

        return Inertia::render('projects/index', [
            'projects' => ProjectResource::collection($projects)->resolve(),
            'covers' => $this->covers($projects->modelKeys()),
            'clients' => $this->clientOptions($request),
            'can' => ['create' => $request->user()->can('create', Project::class)],
        ]);
    }

    public function store(ProjectRequest $request): RedirectResponse
    {
        $this->authorize('create', Project::class);

        $project = Project::create([...$request->projectAttributes(), 'created_by' => $request->user()->id]);
        $project->members()->attach($request->user());
        Activity::record('project.created', $project);

        return to_route('projects.show', $project)->with('success', 'Project created.');
    }

    public function show(Request $request, Project $project): Response
    {
        $this->authorize('view', $project);

        $project->load(['client', 'members' => fn ($q) => $q->orderBy('name')]);
        $user = $request->user();

        $deliverables = $project->deliverables()
            ->with(['latestVersion.uploader:id,name'])
            ->withCount('versions')
            ->latest('updated_at')
            ->get()
            ->map(fn (Deliverable $d) => [
                'id' => $d->id,
                'title' => $d->title,
                'status' => $d->status->value,
                'versions_count' => $d->versions_count,
                'updated_at' => $d->updated_at?->toIso8601String(),
                'latest' => $d->latestVersion ? Deliverables::versionData($d->latestVersion) : null,
            ]);

        return Inertia::render('projects/show', [
            'project' => (new ProjectResource($project))->resolve(),
            'deliverables' => $deliverables,
            'activity' => $project->activities()->with('user:id,name')->latest()->latest('id')->limit(15)->get()->map->toFeedItem(),
            'maxUploadKb' => config('clientnest.max_upload_kb'),
            'clients' => $user->can('update', $project) ? $this->clientOptions($request) : [],
            'addableMembers' => $user->can('update', $project)
                ? $user->currentWorkspace->members()
                    ->whereNotIn('users.id', $project->members->modelKeys())
                    ->orderBy('name')
                    ->get()
                    ->map(fn (User $m) => ['id' => $m->id, 'name' => $m->name, 'role' => $m->pivot->role->value])
                : [],
        ]);
    }

    public function update(ProjectRequest $request, Project $project): RedirectResponse
    {
        $this->authorize('update', $project);

        $project->update($request->projectAttributes());

        return back()->with('success', 'Project updated.');
    }

    public function updateStatus(Request $request, Project $project): RedirectResponse
    {
        $this->authorize('update', $project);

        $validated = $request->validate(['status' => ['required', Rule::enum(ProjectStatus::class)]]);
        $from = $project->status->value;
        $project->update($validated);

        if ($from !== $validated['status']) {
            Activity::record('project.status_changed', $project, $project, ['from' => $from, 'to' => $validated['status']]);
        }

        return back()->with('success', 'Status updated.');
    }

    public function destroy(Project $project): RedirectResponse
    {
        $this->authorize('delete', $project);

        $name = $project->name;
        $project->delete();

        return to_route('projects.index')->with('success', "“{$name}” deleted.");
    }

    public function addMember(Request $request, Project $project): RedirectResponse
    {
        $this->authorize('update', $project);

        $validated = $request->validate([
            'user_id' => [
                'required',
                'integer',
                Rule::exists('workspace_user', 'user_id')->where('workspace_id', $project->workspace_id),
            ],
        ], ['user_id.exists' => 'Choose someone who is in this workspace.']);

        $project->members()->syncWithoutDetaching([$validated['user_id']]);
        $member = User::find($validated['user_id']);
        Activity::record('member.added', $project, $member, ['name' => $member->name]);

        return back()->with('success', "{$member->name} added to the project.");
    }

    public function removeMember(Request $request, Project $project, User $user): RedirectResponse
    {
        $this->authorize('update', $project);

        $project->members()->detach($user->id);

        return back()->with('success', "{$user->name} removed from the project.");
    }

    /** @return array<int, array{id: int, name: string}> */
    private function clientOptions(Request $request): array
    {
        if ($request->user()->currentRole() === WorkspaceRole::Client) {
            return [];
        }

        return Client::orderBy('name')->get(['id', 'name'])->toArray();
    }

    /**
     * The newest uploaded image for each project, shown as a small cover in the list.
     *
     * @param  list<int>  $projectIds
     * @return array<int, string> project id => image URL
     */
    private function covers(array $projectIds): array
    {
        return DeliverableVersion::query()
            ->join('deliverables', 'deliverables.id', '=', 'deliverable_versions.deliverable_id')
            ->whereIn('deliverables.project_id', $projectIds)
            ->where('deliverable_versions.mime_type', 'like', 'image/%')
            ->orderByDesc('deliverable_versions.created_at')
            ->get(['deliverable_versions.*', 'deliverables.project_id'])
            ->unique('project_id')
            ->mapWithKeys(fn (DeliverableVersion $v) => [$v->project_id => Deliverables::versionData($v)['url']])
            ->all();
    }
}
