<?php

use App\Enums\WorkspaceRole;
use App\Models\Client;
use App\Models\Invitation;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\WorkspaceInvitation;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->workspace = Workspace::factory()->create(['owner_id' => $this->admin->id, 'name' => 'Studio Lima']);
    $this->member = User::factory()->create();
    $this->workspace->addMember($this->member, WorkspaceRole::Member);
    foreach ([$this->admin, $this->member] as $user) {
        $user->switchWorkspace($this->workspace);
    }
    $client = Client::factory()->create(['workspace_id' => $this->workspace->id]);
    $this->project = Project::factory()->create(['client_id' => $client->id, 'name' => 'Kopi Hartal site']);
});

/** Sends an invitation as the admin and returns the token from the email. */
function inviteByEmail($test, string $email = 'aisyah@kopihartal.my', string $role = 'client', ?int $projectId = null): string
{
    $test->actingAs($test->admin)
        ->post('/team/invitations', ['email' => $email, 'role' => $role, 'project_id' => $projectId])
        ->assertSessionHasNoErrors();
    auth()->logout();

    $token = null;
    Notification::assertSentTo(new AnonymousNotifiable, WorkspaceInvitation::class, function ($n, $channels, $notifiable) use ($email, &$token) {
        $token = $n->token;

        return $notifiable->routes['mail'] === strtolower($email);
    });

    return $token;
}

it('lets admins invite by email, storing only a hash of the token', function () {
    $token = inviteByEmail($this, 'Aisyah@KopiHartal.my', 'client', $this->project->id);

    $invitation = Invitation::sole();
    expect($invitation->email)->toBe('aisyah@kopihartal.my')
        ->and($invitation->token_hash)->toBe(hash('sha256', $token))
        ->and($invitation->token_hash)->not->toContain($token)
        ->and($invitation->project_id)->toBe($this->project->id);
});

it('stops team members and clients from inviting', function () {
    $this->actingAs($this->member)->post('/team/invitations', ['email' => 'x@y.com', 'role' => 'admin'])->assertForbidden();
    $this->actingAs($this->member)->get('/team')->assertOk()->assertInertia(fn ($page) => $page->where('canInvite', false)->where('invitations', []));
});

it('refuses to invite someone already in the workspace', function () {
    $this->actingAs($this->admin)->post('/team/invitations', ['email' => $this->member->email, 'role' => 'client'])
        ->assertSessionHasErrors('email');
});

it('lets a new person create an account and lands them on the project', function () {
    $token = inviteByEmail($this, 'aisyah@kopihartal.my', 'client', $this->project->id);

    $this->get("/invitations/{$token}")->assertOk()
        ->assertInertia(fn ($page) => $page->component('auth/invitation')->where('state', 'pending')->where('accountExists', false));

    $this->post("/invitations/{$token}/register", [
        'name' => 'Aisyah Rahman', 'password' => 'a-long-password', 'password_confirmation' => 'a-long-password',
    ])->assertRedirect("/projects/{$this->project->id}");

    $user = User::where('email', 'aisyah@kopihartal.my')->sole();
    $this->assertAuthenticatedAs($user);
    expect($user->current_workspace_id)->toBe($this->workspace->id)
        ->and($user->currentRole())->toBe(WorkspaceRole::Client)
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($this->project->members()->whereKey($user->id)->exists())->toBeTrue()
        ->and(Invitation::sole()->accepted_by)->toBe($user->id);

    // The link only works once.
    auth()->logout();
    $this->get("/invitations/{$token}")->assertInertia(fn ($page) => $page->where('state', 'used'));
    $this->post("/invitations/{$token}/register", ['name' => 'X', 'password' => 'a-long-password', 'password_confirmation' => 'a-long-password'])
        ->assertNotFound();
});

it('lets someone with an account log in and accept', function () {
    $existing = User::factory()->create(['email' => 'nadia@example.com']);
    $token = inviteByEmail($this, 'nadia@example.com', 'member');

    $this->get("/invitations/{$token}")->assertInertia(fn ($page) => $page->where('accountExists', true));
    expect(session('url.intended'))->toEndWith("/invitations/{$token}");

    $this->actingAs($existing)->post("/invitations/{$token}/accept")->assertRedirect('/dashboard');
    expect($existing->fresh()->belongsToWorkspace($this->workspace))->toBeTrue()
        ->and($existing->fresh()->currentRole())->toBe(WorkspaceRole::Member);
});

it('will not let a different account accept', function () {
    $token = inviteByEmail($this, 'nadia@example.com', 'admin');
    $someoneElse = User::factory()->withWorkspace()->create();

    $this->actingAs($someoneElse)->post("/invitations/{$token}/accept")->assertSessionHas('error');
    expect($someoneElse->fresh()->belongsToWorkspace($this->workspace))->toBeFalse();
});

it('expires links after a week, and cancelled or replaced links stop working', function () {
    $first = inviteByEmail($this, 'nadia@example.com');
    $second = inviteByEmail($this, 'nadia@example.com');

    $this->get("/invitations/{$first}")->assertInertia(fn ($page) => $page->where('state', 'invalid'));
    $this->get("/invitations/{$second}")->assertInertia(fn ($page) => $page->where('state', 'pending'));

    $this->travel(Invitation::VALID_FOR_DAYS + 1)->days();
    $this->get("/invitations/{$second}")->assertInertia(fn ($page) => $page->where('state', 'expired'));
    $this->travelBack();

    $this->actingAs($this->admin)->delete('/team/invitations/'.Invitation::sole()->id)->assertRedirect();
    auth()->logout();
    $this->get("/invitations/{$second}")->assertInertia(fn ($page) => $page->where('state', 'invalid'));
});

it('keeps each workspace’s invitations to itself', function () {
    inviteByEmail($this, 'nadia@example.com');
    $otherAdmin = User::factory()->withWorkspace()->create();

    $this->actingAs($otherAdmin)->delete('/team/invitations/'.Invitation::sole()->id)->assertNotFound();
    $this->actingAs($otherAdmin)->post('/team/invitations/'.Invitation::sole()->id.'/resend')->assertNotFound();
    expect(Invitation::count())->toBe(1);
});

it('will not invite to a project in another workspace', function () {
    $other = User::factory()->withWorkspace()->create();
    $otherProject = Project::factory()->create([
        'client_id' => Client::factory()->create(['workspace_id' => $other->current_workspace_id])->id,
    ]);

    $this->actingAs($this->admin)
        ->post('/team/invitations', ['email' => 'x@y.com', 'role' => 'client', 'project_id' => $otherProject->id])
        ->assertSessionHasErrors('project_id');
});
