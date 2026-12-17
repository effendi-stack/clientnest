<?php

namespace App\Http\Controllers;

use App\Actions\DecideDeliverable;
use App\Actions\UploadDeliverableVersion;
use App\Enums\DeliverableStatus;
use App\Models\Activity;
use App\Models\Comment;
use App\Models\Deliverable;
use App\Models\DeliverableVersion;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DeliverableController extends Controller
{
    public function store(Request $request, Project $project, UploadDeliverableVersion $upload): RedirectResponse
    {
        $this->authorize('update', $project);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:2000'],
            'file' => $this->fileRules(),
        ], $this->messages() + ['title.required' => 'Give the design a name, like “Homepage”.']);

        $version = $upload->handle($project, $request->user(), $request->file('file'), details: $validated);

        return to_route('projects.deliverables.show', [$project, $version->deliverable_id])
            ->with('success', "{$validated['title']} uploaded.");
    }

    public function show(Request $request, Project $project, Deliverable $deliverable): Response
    {
        $this->authorize('view', $deliverable);

        $deliverable->load(['versions.uploader:id,name', 'decider:id,name']);
        $user = $request->user();

        return Inertia::render('deliverables/show', [
            'project' => ['id' => $project->id, 'name' => $project->name, 'client' => $project->client?->name],
            'deliverable' => [
                'id' => $deliverable->id,
                'title' => $deliverable->title,
                'description' => $deliverable->description,
                'status' => $deliverable->status->value,
                'decision_note' => $deliverable->decision_note,
                'decided_at' => $deliverable->decided_at?->toIso8601String(),
                'decider' => $deliverable->decider?->only(['id', 'name']),
                'versions' => $deliverable->versions->map(fn (DeliverableVersion $v) => $this->versionData($v))->values(),
            ],
            'history' => Activity::query()
                ->where('subject_type', $deliverable->getMorphClass())
                ->where('subject_id', $deliverable->id)
                ->with('user:id,name')
                ->latest()
                ->latest('id')
                ->limit(30)
                ->get()
                ->map->toFeedItem(),
            'comments' => $deliverable->comments()
                ->whereNull('parent_id')
                ->with(['author:id,name', 'resolver:id,name', 'replies.author:id,name'])
                ->orderByRaw('pin_number is null, pin_number')
                ->oldest()
                ->get()
                ->map(fn (Comment $c) => $c->toThread() + [
                    'can' => ['resolve' => $user->can('resolve', $c), 'delete' => $user->can('delete', $c)],
                ]),
            'can' => [
                'upload' => $user->can('upload', $deliverable),
                'decide' => $user->can('decide', $deliverable),
            ],
            'maxUploadKb' => config('clientnest.max_upload_kb'),
        ]);
    }

    public function storeVersion(Request $request, Project $project, Deliverable $deliverable, UploadDeliverableVersion $upload): RedirectResponse
    {
        $this->authorize('upload', $deliverable);

        $validated = $request->validate([
            'file' => $this->fileRules(),
            'note' => ['nullable', 'string', 'max:1000'],
        ], $this->messages());

        $version = $upload->handle($project, $request->user(), $request->file('file'), $deliverable, $validated);

        return back()->with('success', "Version {$version->number} uploaded and sent for review.");
    }

    public function decide(Request $request, Project $project, Deliverable $deliverable, DecideDeliverable $decide): RedirectResponse
    {
        $this->authorize('decide', $deliverable);

        $validated = $request->validate([
            'decision' => ['required', Rule::in([DeliverableStatus::Approved->value, DeliverableStatus::ChangesRequested->value])],
            'note' => [
                Rule::requiredIf($request->input('decision') === DeliverableStatus::ChangesRequested->value),
                'nullable', 'string', 'max:2000',
            ],
        ], ['note.required' => 'Tell the team what to change, so the next version gets it right.']);

        $decision = DeliverableStatus::from($validated['decision']);
        $decide->handle($deliverable, $request->user(), $decision, $validated['note'] ?? null);

        return back()->with('success', $decision === DeliverableStatus::Approved
            ? "{$deliverable->title} approved."
            : 'Changes requested. The team has been told.');
    }

    /** Streams a design file after checking the viewer may see its project. */
    public function file(Request $request, DeliverableVersion $version): StreamedResponse
    {
        $deliverable = Deliverable::findOrFail($version->deliverable_id);
        $this->authorize('view', $deliverable);

        // ?thumb=1 serves the small preview made at upload, when there is one.
        $thumb = $request->boolean('thumb') && $version->thumb_path;
        $path = $thumb ? $version->thumb_path : $version->path;
        $disk = Storage::disk($version->disk);

        return response()->stream(function () use ($disk, $path) {
            $stream = $disk->readStream($path);
            fpassthru($stream);
            fclose($stream);
        }, 200, [
            'Content-Type' => $thumb ? 'image/jpeg' : $version->mime_type,
            'Content-Length' => $thumb ? $disk->size($path) : $version->size_bytes,
            'Content-Disposition' => ($request->boolean('download') ? 'attachment' : 'inline').'; filename="'.addslashes($version->original_name).'"',
            'Cache-Control' => 'private, max-age=86400, immutable',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /** @return array<string, mixed> */
    public static function versionData(DeliverableVersion $v): array
    {
        return [
            'id' => $v->id,
            'number' => $v->number,
            'original_name' => $v->original_name,
            'mime_type' => $v->mime_type,
            'is_image' => $v->isImage(),
            'size_bytes' => $v->size_bytes,
            'width' => $v->width,
            'height' => $v->height,
            'note' => $v->note,
            'uploader' => $v->uploader?->only(['id', 'name']),
            'created_at' => $v->created_at?->toIso8601String(),
            // The key changes whenever the stored file does, so the long browser cache never shows a stale image.
            'url' => route('deliverable-versions.file', ['version' => $v, 'k' => substr(md5($v->path), 0, 10)]),
            'download_url' => route('deliverable-versions.file', ['version' => $v, 'download' => 1]),
            'thumb_url' => $v->thumb_path
                ? route('deliverable-versions.file', ['version' => $v, 'thumb' => 1, 'k' => substr(md5($v->thumb_path), 0, 10)])
                : null,
        ];
    }

    /** @return list<mixed> */
    private function fileRules(): array
    {
        return ['required', 'file', 'mimes:png,jpg,jpeg,webp,gif,pdf', 'max:'.config('clientnest.max_upload_kb')];
    }

    /** @return array<string, string> */
    private function messages(): array
    {
        $mb = (int) round(config('clientnest.max_upload_kb') / 1024);

        return [
            'file.required' => 'Choose a file to upload.',
            'file.mimes' => 'Upload a PNG, JPG, WebP, GIF or PDF.',
            'file.max' => "That file is larger than {$mb} MB. Export it smaller or as a JPG.",
            'file.uploaded' => "The upload didn’t finish. Files must be under {$mb} MB.",
        ];
    }
}
