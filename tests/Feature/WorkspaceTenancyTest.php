<?php

use App\Enums\WorkspaceRole;
use App\Models\Client;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Inertia\Testing\AssertableInertia as Assert;

/** A workspace with an admin, a client, and one project. */
function agency(string $name = 'Studio Lantern'): array
{
    $admin = User::factory()->create();
    $workspace = Workspace::factory()->create(['name' => $name, 'owner_id' => $admin->id]);
    $admin->switchWorkspace($workspace);
    $client = Client::factory()->create(['workspace_id' => $workspace->id]);
    $project = Project::factory()->create(['client_id' => $client->id, 'name' => "{$name} project"]);

    return [$workspace, $admin, $client, $project];
}

it('gives every new account its own workspace as admin', function () {
    $this->post('/register', [
        'name' => 'Nadia Hassan',
        'email' => 'nadia@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $user = User::where('email', 'nadia@example.com')->first();

    expect($user->currentWorkspace->name)->toBe('Nadia’s studio')
        ->and($user->currentRole())->toBe(WorkspaceRole::Admin);
});

it('creates a workspace for a signed-in user who has none', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->get('/dashboard')->assertOk();

    expect($user->fresh()->current_workspace_id)->not->toBeNull();
});

it('never lists another workspace’s projects', function () {
    [, $adminA, , $projectA] = agency('Studio A');
    [, , , $projectB] = agency('Studio B');

    $this->actingAs($adminA)
        ->get('/projects')
        ->assertInertia(fn (Assert $page) => $page
            ->has('projects', 1)
            ->where('projects.0.id', $projectA->id));

    expect($projectB->exists)->toBeTrue();
});

it('returns 404 for a project in another workspace', function () {
    [, $adminA] = agency('Studio A');
    [, , , $projectB] = agency('Studio B');

    $this->actingAs($adminA)->get("/projects/{$projectB->id}")->assertNotFound();
    $this->actingAs($adminA)->delete("/projects/{$projectB->id}")->assertNotFound();

    expect(Project::withoutGlobalScopes()->find($projectB->id))->not->toBeNull();
});

it('rejects a client from another workspace when creating a project', function () {
    [, $adminA] = agency('Studio A');
    [, , $clientB] = agency('Studio B');

    $this->actingAs($adminA)
        ->post('/projects', ['name' => 'Sneaky', 'client_id' => $clientB->id, 'status' => 'planning'])
        ->assertSessionHasErrors(['client_id' => 'Choose a client from this workspace.']);
});

it('switches only to workspaces the user belongs to', function () {
    [$workspaceA, $adminA] = agency('Studio A');
    [$workspaceB] = agency('Studio B');
    $other = Workspace::factory()->create();
    $workspaceB->addMember($adminA, WorkspaceRole::Member);

    $this->actingAs($adminA)->post("/workspaces/{$workspaceB->id}/switch")->assertRedirect('/dashboard');
    expect($adminA->fresh()->current_workspace_id)->toBe($workspaceB->id);

    $this->actingAs($adminA)->post("/workspaces/{$other->id}/switch")->assertForbidden();
    expect($adminA->fresh()->current_workspace_id)->toBe($workspaceB->id)
        ->and($workspaceA->id)->not->toBe($workspaceB->id);
});
