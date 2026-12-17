<?php

use App\Enums\WorkspaceRole;
use App\Models\Client;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->admin = User::factory()->create();
    $this->workspace = Workspace::factory()->create(['owner_id' => $this->admin->id]);
    $this->member = User::factory()->create();
    $this->clientUser = User::factory()->create();
    $this->workspace->addMember($this->member, WorkspaceRole::Member);
    $this->workspace->addMember($this->clientUser, WorkspaceRole::Client);

    foreach ([$this->admin, $this->member, $this->clientUser] as $user) {
        $user->switchWorkspace($this->workspace);
    }

    $this->client = Client::factory()->create(['workspace_id' => $this->workspace->id]);
    $this->shared = Project::factory()->create(['client_id' => $this->client->id, 'budget_cents' => 1_850_000]);
    $this->internal = Project::factory()->create(['client_id' => $this->client->id]);
    $this->shared->members()->attach($this->clientUser);
});

it('lets team members create projects and stores the budget in sen', function () {
    $this->actingAs($this->member)
        ->post('/projects', [
            'name' => 'Loyalty card redesign',
            'client_id' => $this->client->id,
            'status' => 'planning',
            'due_date' => '2027-01-08',
            'budget' => '18500.50',
        ])
        ->assertRedirect()
        ->assertSessionHas('success', 'Project created.');

    $project = Project::where('name', 'Loyalty card redesign')->firstOrFail();

    expect($project->budget_cents)->toBe(1_850_050)
        ->and($project->workspace_id)->toBe($this->workspace->id)
        ->and($project->members->pluck('id')->all())->toBe([$this->member->id]);
});

it('shows clients only the projects they were added to, without budgets', function () {
    $this->actingAs($this->clientUser)
        ->get('/projects')
        ->assertInertia(fn (Assert $page) => $page
            ->has('projects', 1)
            ->where('projects.0.id', $this->shared->id)
            ->missing('projects.0.budget_cents')
            ->where('can.create', false));

    $this->actingAs($this->clientUser)->get("/projects/{$this->shared->id}")->assertOk();
    $this->actingAs($this->clientUser)->get("/projects/{$this->internal->id}")->assertForbidden();
});

it('stops clients from changing projects or seeing the client list', function () {
    $this->shared->update(['status' => 'planning']);

    $this->actingAs($this->clientUser)
        ->post('/projects', ['name' => 'Nope', 'client_id' => $this->client->id, 'status' => 'planning'])
        ->assertForbidden();
    $this->actingAs($this->clientUser)->patch("/projects/{$this->shared->id}/status", ['status' => 'done'])->assertForbidden();
    $this->actingAs($this->clientUser)->get('/clients')->assertForbidden();

    expect($this->shared->fresh()->status->value)->toBe('planning');
});

it('lets only admins delete projects', function () {
    $this->actingAs($this->member)->delete("/projects/{$this->internal->id}")->assertForbidden();
    $this->actingAs($this->admin)->delete("/projects/{$this->internal->id}")->assertRedirect('/projects');

    expect(Project::find($this->internal->id))->toBeNull();
});

it('updates the status from the project page', function () {
    $this->actingAs($this->member)
        ->patch("/projects/{$this->internal->id}/status", ['status' => 'review'])
        ->assertSessionHas('success', 'Status updated.');

    expect($this->internal->fresh()->status->value)->toBe('review');
});

it('only adds people who are in the workspace', function () {
    $outsider = User::factory()->create();

    $this->actingAs($this->admin)
        ->post("/projects/{$this->internal->id}/members", ['user_id' => $outsider->id])
        ->assertSessionHasErrors(['user_id' => 'Choose someone who is in this workspace.']);

    $this->actingAs($this->admin)
        ->post("/projects/{$this->internal->id}/members", ['user_id' => $this->clientUser->id])
        ->assertSessionHasNoErrors();

    expect($this->internal->members()->whereKey($this->clientUser->id)->exists())->toBeTrue();
});

it('summarises active work on the dashboard', function () {
    $this->shared->update(['status' => 'review', 'due_date' => today()->addDays(3)]);
    $this->internal->update(['status' => 'done']);

    $this->actingAs($this->admin)
        ->get('/dashboard')
        ->assertInertia(fn (Assert $page) => $page
            ->where('stats.active', 1)
            ->where('stats.review', 1)
            ->where('stats.due_soon', 1)
            ->where('stats.budget_cents', 1_850_000)
            ->has('upcoming', 1));
});
