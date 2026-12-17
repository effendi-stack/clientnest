<?php

use App\Enums\WorkspaceRole;
use App\Models\Client;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

it('shows a ClientNest page for links that go nowhere', function () {
    $this->get('/this-page-does-not-exist')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 404));
});

it('shows a ClientNest page when access is refused', function () {
    $admin = User::factory()->create();
    $workspace = Workspace::factory()->create(['owner_id' => $admin->id]);
    $clientUser = User::factory()->create();
    $workspace->addMember($clientUser, WorkspaceRole::Client);
    $clientUser->switchWorkspace($workspace);
    $admin->switchWorkspace($workspace);

    $project = Project::factory()->create([
        'workspace_id' => $workspace->id,
        'client_id' => Client::factory()->create(['workspace_id' => $workspace->id])->id,
    ]);

    // A client who isn't on the project.
    $this->actingAs($clientUser)->get(route('projects.show', $project))
        ->assertForbidden()
        ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 403));
});

it('keeps JSON errors as JSON', function () {
    $this->getJson('/this-page-does-not-exist')->assertNotFound()->assertJsonStructure(['message']);
});

it('sends people back with a message when the form expired', function () {
    Route::middleware('web')->post('/_expired', fn () => abort(419));

    $this->from('/settings/profile')->post('/_expired')
        ->assertRedirect('/settings/profile')
        ->assertSessionHas('error');
});

it('hides server error details once the app is live', function () {
    config(['app.debug' => false]);
    Route::middleware('web')->get('/_broken', fn () => throw new RuntimeException('secret detail'));

    $this->get('/_broken')
        ->assertStatus(500)
        ->assertDontSee('secret detail')
        ->assertInertia(fn (Assert $page) => $page->component('error')->where('status', 500));
});
