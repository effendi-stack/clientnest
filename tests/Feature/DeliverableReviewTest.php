<?php

use App\Enums\WorkspaceRole;
use App\Models\Activity;
use App\Models\Client;
use App\Models\Deliverable;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\DeliverableDecided;
use App\Notifications\DeliverableReadyForReview;
use Illuminate\Http\UploadedFile;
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
});

function uploadDesign($test, string $title = 'Homepage'): Deliverable
{
    $test->actingAs($test->member)
        ->post("/projects/{$test->project->id}/deliverables", [
            'title' => $title,
            'file' => UploadedFile::fake()->image('homepage.png', 1440, 1024),
        ])
        ->assertSessionHasNoErrors();

    return Deliverable::latest('id')->firstOrFail();
}

it('stores the first upload privately as version 1 and tells the client', function () {
    $deliverable = uploadDesign($this);
    $version = $deliverable->versions()->first();

    expect($version->number)->toBe(1)
        ->and($version->width)->toBe(1440)
        ->and($version->height)->toBe(1024)
        ->and($deliverable->status->value)->toBe('pending');

    Storage::disk('local')->assertExists($version->path);
    expect($version->path)->toStartWith("workspaces/{$this->workspace->id}/");

    Notification::assertSentTo($this->clientUser, DeliverableReadyForReview::class);
    Notification::assertNotSentTo([$this->member, $this->admin], DeliverableReadyForReview::class);
    expect(Activity::where('action', 'deliverable.uploaded')->count())->toBe(1);
});

it('rejects files that are not designs', function () {
    $this->actingAs($this->member)
        ->post("/projects/{$this->project->id}/deliverables", [
            'title' => 'Sneaky',
            'file' => UploadedFile::fake()->create('script.php', 4, 'text/x-php'),
        ])
        ->assertSessionHasErrors(['file' => 'Upload a PNG, JPG, WebP, GIF or PDF.']);

    expect(Deliverable::count())->toBe(0);
});

it('lets the client request changes, but only with a note', function () {
    $deliverable = uploadDesign($this);
    $url = "/projects/{$this->project->id}/deliverables/{$deliverable->id}/decision";

    $this->actingAs($this->clientUser)
        ->post($url, ['decision' => 'changes_requested'])
        ->assertSessionHasErrors('note');

    $this->actingAs($this->clientUser)
        ->post($url, ['decision' => 'changes_requested', 'note' => 'Make the logo bigger.'])
        ->assertSessionHas('success');

    $deliverable->refresh();
    expect($deliverable->status->value)->toBe('changes_requested')
        ->and($deliverable->decision_note)->toBe('Make the logo bigger.')
        ->and($deliverable->decided_by)->toBe($this->clientUser->id);

    Notification::assertSentTo($this->member, DeliverableDecided::class);
    Notification::assertNotSentTo($this->clientUser, DeliverableDecided::class);
});

it('sends a new version back to review as v2', function () {
    $deliverable = uploadDesign($this);
    $this->actingAs($this->clientUser)->post(
        "/projects/{$this->project->id}/deliverables/{$deliverable->id}/decision",
        ['decision' => 'changes_requested', 'note' => 'Bigger logo.'],
    );

    $this->actingAs($this->member)
        ->post("/projects/{$this->project->id}/deliverables/{$deliverable->id}/versions", [
            'file' => UploadedFile::fake()->image('homepage-v2.png'),
            'note' => 'Logo is larger now.',
        ])
        ->assertSessionHas('success', 'Version 2 uploaded and sent for review.');

    $deliverable->refresh();
    expect($deliverable->versions()->pluck('number')->all())->toBe([1, 2])
        ->and($deliverable->status->value)->toBe('pending')
        ->and($deliverable->decision_note)->toBeNull();
});

it('lets clients approve, but not team members', function () {
    $deliverable = uploadDesign($this);
    $url = "/projects/{$this->project->id}/deliverables/{$deliverable->id}/decision";

    $this->actingAs($this->member)->post($url, ['decision' => 'approved'])->assertForbidden();
    $this->actingAs($this->clientUser)->post($url, ['decision' => 'approved'])->assertSessionHas('success');

    expect($deliverable->fresh()->status->value)->toBe('approved');
});

it('stops clients from uploading', function () {
    $this->actingAs($this->clientUser)
        ->post("/projects/{$this->project->id}/deliverables", [
            'title' => 'Mine',
            'file' => UploadedFile::fake()->image('x.png'),
        ])
        ->assertForbidden();
});

it('serves files only to people who can see the project', function () {
    $deliverable = uploadDesign($this);
    $version = $deliverable->versions()->first();
    $outsider = User::factory()->withWorkspace()->create();
    $clientNotOnProject = User::factory()->create();
    $this->workspace->addMember($clientNotOnProject, WorkspaceRole::Client);
    $clientNotOnProject->switchWorkspace($this->workspace);

    $this->actingAs($this->clientUser)->get("/files/{$version->id}")->assertOk()->assertHeader('Content-Type', 'image/png');
    $this->actingAs($clientNotOnProject)->get("/files/{$version->id}")->assertForbidden();
    $this->actingAs($outsider)->get("/files/{$version->id}")->assertNotFound();
    auth()->logout();
    $this->get("/files/{$version->id}")->assertRedirect('/login');
});

it('makes a small preview of the top of tall designs', function () {
    $this->actingAs($this->member)->post("/projects/{$this->project->id}/deliverables", [
        'title' => 'Landing page',
        'file' => UploadedFile::fake()->image('landing.png', 1440, 4200),
    ])->assertSessionHasNoErrors();
    $version = Deliverable::latest('id')->firstOrFail()->versions()->first();

    Storage::disk('local')->assertExists($version->thumb_path);
    [$width, $height] = getimagesizefromstring(Storage::disk('local')->get($version->thumb_path));
    expect([$width, $height])->toBe([640, 480]);

    $this->actingAs($this->clientUser)->get("/files/{$version->id}?thumb=1")
        ->assertOk()->assertHeader('Content-Type', 'image/jpeg');
    $outsider = User::factory()->withWorkspace()->create();
    $this->actingAs($outsider)->get("/files/{$version->id}?thumb=1")->assertNotFound();
});

it('skips the preview for PDFs and still serves them', function () {
    $this->actingAs($this->member)->post("/projects/{$this->project->id}/deliverables", [
        'title' => 'Brand guidelines',
        'file' => UploadedFile::fake()->create('guidelines.pdf', 120, 'application/pdf'),
    ])->assertSessionHasNoErrors();
    $version = Deliverable::latest('id')->firstOrFail()->versions()->first();

    expect($version->thumb_path)->toBeNull();
    $this->actingAs($this->clientUser)->get("/files/{$version->id}?thumb=1")
        ->assertOk()->assertHeader('Content-Type', 'application/pdf');
});

it('keeps a deliverable inside its own project in the URL', function () {
    $deliverable = uploadDesign($this);
    $otherProject = Project::factory()->create(['client_id' => $this->project->client_id]);

    $this->actingAs($this->admin)
        ->get("/projects/{$otherProject->id}/deliverables/{$deliverable->id}")
        ->assertNotFound();
});
