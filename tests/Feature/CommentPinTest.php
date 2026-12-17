<?php

use App\Enums\WorkspaceRole;
use App\Events\DeliverableChanged;
use App\Models\Activity;
use App\Models\Client;
use App\Models\Comment;
use App\Models\Deliverable;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->workspace = Workspace::factory()->create(['owner_id' => $this->admin->id]);
    $this->member = User::factory()->create();
    $this->clientUser = User::factory()->create();
    $this->workspace->addMember($this->member, WorkspaceRole::Member);
    $this->workspace->addMember($this->clientUser, WorkspaceRole::Client);
    foreach ([$this->admin, $this->member, $this->clientUser] as $user) {
        $user->switchWorkspace($this->workspace);
    }

    $client = Client::factory()->create(['workspace_id' => $this->workspace->id]);
    $this->project = Project::factory()->create(['client_id' => $client->id]);
    $this->project->members()->attach([$this->member->id, $this->clientUser->id]);

    $this->actingAs($this->member)->post("/projects/{$this->project->id}/deliverables", [
        'title' => 'Homepage',
        'file' => UploadedFile::fake()->image('homepage.png', 1440, 1024),
    ])->assertSessionHasNoErrors();

    $this->deliverable = Deliverable::latest('id')->firstOrFail();
    $this->v1 = $this->deliverable->versions()->first();
    $this->commentsUrl = "/projects/{$this->project->id}/deliverables/{$this->deliverable->id}/comments";
});

function pin($test, User $user, float $x, float $y, string $body = 'Make this bigger', ?int $versionId = null)
{
    return $test->actingAs($user)->post($test->commentsUrl, [
        'body' => $body,
        'version_id' => $versionId ?? $test->v1->id,
        'pin_x' => $x,
        'pin_y' => $y,
    ]);
}

it('numbers pins per version and records them in the activity log', function () {
    pin($this, $this->clientUser, 0.1, 0.2)->assertSessionHas('success', 'Comment 1 pinned.');
    pin($this, $this->member, 0.5, 0.5)->assertSessionHas('success', 'Comment 2 pinned.');

    expect(Comment::pluck('pin_number')->all())->toBe([1, 2])
        ->and(Comment::first()->pin_x)->toBe(0.1);

    // A new version starts counting from 1 again.
    $this->actingAs($this->member)->post("/projects/{$this->project->id}/deliverables/{$this->deliverable->id}/versions", [
        'file' => UploadedFile::fake()->image('v2.png', 1440, 1024),
    ]);
    $v2 = $this->deliverable->versions()->where('number', 2)->firstOrFail();
    pin($this, $this->clientUser, 0.3, 0.3, versionId: $v2->id)->assertSessionHas('success', 'Comment 1 pinned.');

    $activity = Activity::where('action', 'comment.added')->latest('id')->first();
    expect($activity->meta)->toMatchArray(['title' => 'Homepage', 'version' => 2, 'pin' => 1]);
});

it('keeps pins on the design', function (float $x, float $y, string $field) {
    pin($this, $this->clientUser, $x, $y)->assertSessionHasErrors([$field => 'Place the pin on the design.']);
    expect(Comment::count())->toBe(0);
})->with([
    'past the right edge' => [1.2, 0.5, 'pin_x'],
    'above the top' => [0.5, -0.1, 'pin_y'],
]);

it('needs some text', function () {
    pin($this, $this->clientUser, 0.5, 0.5, '   ')->assertSessionHasErrors(['body' => 'Write a comment first.']);
});

it('rejects a version from another design', function () {
    $this->actingAs($this->member)->post("/projects/{$this->project->id}/deliverables", [
        'title' => 'Order page',
        'file' => UploadedFile::fake()->image('order.png'),
    ]);
    $otherVersion = Deliverable::where('title', 'Order page')->firstOrFail()->versions()->first();

    pin($this, $this->clientUser, 0.5, 0.5, versionId: $otherVersion->id)->assertSessionHasErrors('version_id');
});

it('threads replies under a pin, one level deep', function () {
    pin($this, $this->clientUser, 0.2, 0.2);
    $thread = Comment::firstOrFail();

    $this->actingAs($this->member)->post($this->commentsUrl, [
        'body' => 'On it.',
        'version_id' => $this->v1->id,
        'parent_id' => $thread->id,
        'pin_x' => 0.9, // ignored: replies are never pins
        'pin_y' => 0.9,
    ])->assertSessionHas('success', 'Reply posted.');

    $reply = Comment::latest('id')->first();
    expect($reply->parent_id)->toBe($thread->id)
        ->and($reply->pin_number)->toBeNull()
        ->and($reply->pin_x)->toBeNull();

    // No replies to replies.
    $this->post($this->commentsUrl, ['body' => 'Nested', 'version_id' => $this->v1->id, 'parent_id' => $reply->id])
        ->assertSessionHasErrors('parent_id');
});

it('lets the team or the author resolve, but not other clients', function () {
    pin($this, $this->clientUser, 0.2, 0.2);
    $thread = Comment::firstOrFail();
    $resolveUrl = "{$this->commentsUrl}/{$thread->id}/resolve";

    $otherClient = User::factory()->create();
    $this->workspace->addMember($otherClient, WorkspaceRole::Client);
    $otherClient->switchWorkspace($this->workspace);
    $this->project->members()->attach($otherClient);

    $this->actingAs($otherClient)->patch($resolveUrl)->assertForbidden();

    $this->actingAs($this->member)->patch($resolveUrl)->assertSessionHas('success', 'Marked as resolved.');
    expect($thread->fresh()->resolved_by)->toBe($this->member->id);

    $this->actingAs($this->clientUser)->patch($resolveUrl)->assertSessionHas('success', 'Reopened.');
    expect($thread->fresh()->resolved_at)->toBeNull();
});

it('only lets the author or an admin delete a comment', function () {
    pin($this, $this->clientUser, 0.2, 0.2);
    $thread = Comment::firstOrFail();
    $url = "{$this->commentsUrl}/{$thread->id}";

    $this->actingAs($this->member)->delete($url)->assertForbidden();
    $this->actingAs($this->admin)->delete($url)->assertSessionHas('success', 'Comment deleted.');

    expect(Comment::count())->toBe(0);
});

it('hides comments from people outside the project or workspace', function () {
    $outsider = User::factory()->create();
    $outsider->switchWorkspace(Workspace::factory()->create(['owner_id' => $outsider->id]));

    pin($this, $outsider, 0.5, 0.5)->assertNotFound();

    $strangerClient = User::factory()->create();
    $this->workspace->addMember($strangerClient, WorkspaceRole::Client);
    $strangerClient->switchWorkspace($this->workspace);

    pin($this, $strangerClient, 0.5, 0.5)->assertForbidden();
    expect(Comment::withoutGlobalScopes()->count())->toBe(0);
});

it('tells everyone watching the design that something changed', function () {
    Event::fake([DeliverableChanged::class]);

    pin($this, $this->clientUser, 0.4, 0.4);

    Event::assertDispatched(DeliverableChanged::class, function (DeliverableChanged $event) {
        return $event->deliverableId === $this->deliverable->id
            && $event->what === 'comment.added'
            && $event->byUserId === $this->clientUser->id
            && $event->broadcastOn()[0]->name === "presence-deliverables.{$this->deliverable->id}";
    });
});

it('only lets people who can see the design join its live channel', function () {
    config([
        'broadcasting.default' => 'reverb',
        'broadcasting.connections.reverb.key' => 'test-key',
        'broadcasting.connections.reverb.secret' => 'test-secret',
        'broadcasting.connections.reverb.app_id' => '1',
    ]);
    // Channel rules attach to the broadcaster that was active at boot (null in tests): register them on Reverb's.
    Broadcast::purge();
    require base_path('routes/channels.php');
    $join = fn (User $user) => $this->actingAs($user)->post('/broadcasting/auth', [
        'socket_id' => '1234.5678',
        'channel_name' => "presence-deliverables.{$this->deliverable->id}",
    ]);

    $response = $join($this->clientUser)->assertOk();
    expect(json_decode($response->json('channel_data'), true)['user_info'])
        ->toMatchArray(['id' => $this->clientUser->id, 'name' => $this->clientUser->name, 'role' => 'client']);

    $strangerClient = User::factory()->create();
    $this->workspace->addMember($strangerClient, WorkspaceRole::Client);
    $strangerClient->switchWorkspace($this->workspace);
    $join($strangerClient)->assertForbidden();

    $outsider = User::factory()->create();
    $outsider->switchWorkspace(Workspace::factory()->create(['owner_id' => $outsider->id]));
    $join($outsider)->assertForbidden();
});

it('sends pins and threads to the design page', function () {
    pin($this, $this->clientUser, 0.25, 0.75, 'Bigger logo');

    $this->actingAs($this->clientUser)
        ->get("/projects/{$this->project->id}/deliverables/{$this->deliverable->id}")
        ->assertInertia(fn ($page) => $page
            ->component('deliverables/show')
            ->has('comments', 1)
            ->where('comments.0.pin', ['x' => 0.25, 'y' => 0.75, 'number' => 1])
            ->where('comments.0.body', 'Bigger logo')
            ->where('comments.0.can', ['resolve' => true, 'delete' => true]));
});
