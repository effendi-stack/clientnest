<?php

namespace App\Actions;

use App\Enums\DeliverableStatus;
use App\Events\DeliverableChanged;
use App\Models\Activity;
use App\Models\Deliverable;
use App\Models\DeliverableVersion;
use App\Models\Project;
use App\Models\User;
use App\Notifications\DeliverableReadyForReview;
use App\Support\Thumbnail;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

/**
 * Stores a design file as the next version of a deliverable (creating the deliverable
 * for a first upload), sends it back to review and lets the client know.
 */
class UploadDeliverableVersion
{
    /** @param array{title?: string, description?: string|null, note?: string|null} $details */
    public function handle(Project $project, User $uploader, UploadedFile $file, ?Deliverable $deliverable = null, array $details = []): DeliverableVersion
    {
        $disk = config('clientnest.deliverables_disk');
        $path = $file->storeAs(
            "workspaces/{$project->workspace_id}/projects/{$project->id}",
            Str::uuid().'.'.$file->extension(),
            ['disk' => $disk],
        );

        $thumbPath = null;
        if (str_starts_with((string) $file->getMimeType(), 'image/') && ($thumb = Thumbnail::fromFile($file->getRealPath()))) {
            $thumbPath = preg_replace('/\.[^.\/]+$/', '', $path).'-thumb.jpg';
            Storage::disk($disk)->put($thumbPath, $thumb);
        }

        $isNew = $deliverable === null;

        try {
            $version = DB::transaction(fn () => $this->createVersion($project, $uploader, $file, $deliverable, $details, $disk, $path, $thumbPath));
        } catch (Throwable $e) {
            Storage::disk($disk)->delete(array_filter([$path, $thumbPath])); // don't leave orphan files behind
            throw $e;
        }

        $deliverable = $version->deliverable;

        Activity::record($isNew ? 'deliverable.uploaded' : 'version.uploaded', $project, $deliverable, [
            'title' => $deliverable->title,
            'version' => $version->number,
        ], $uploader);

        $reviewers = $project->members()
            ->whereKeyNot($uploader->id)
            ->get()
            ->filter(fn (User $member) => $member->roleIn($project->workspace_id)?->isStaff() === false);

        DeliverableChanged::dispatch($deliverable->id, 'version', $uploader->id, $uploader->name);

        Notification::send($reviewers, new DeliverableReadyForReview($deliverable, $version, $uploader));

        return $version;
    }

    private function createVersion(Project $project, User $uploader, UploadedFile $file, ?Deliverable $deliverable, array $details, string $disk, string $path, ?string $thumbPath): DeliverableVersion
    {
        $deliverable ??= $project->deliverables()->create([
            'title' => $details['title'],
            'description' => $details['description'] ?? null,
            'created_by' => $uploader->id,
        ]);

        // Re-read and lock the row: two uploads at once can't both become "v3", and we never
        // update a stale copy (an unchanged-looking status would silently skip the save).
        $deliverable = Deliverable::whereKey($deliverable->id)->lockForUpdate()->firstOrFail();
        $next = (int) $deliverable->versions()->max('number') + 1;

        [$width, $height] = str_starts_with((string) $file->getMimeType(), 'image/')
            ? (@getimagesize($file->getRealPath()) ?: [null, null])
            : [null, null];

        $version = $deliverable->versions()->create([
            'number' => $next,
            'disk' => $disk,
            'path' => $path,
            'thumb_path' => $thumbPath,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType(),
            'size_bytes' => $file->getSize(),
            'width' => $width,
            'height' => $height,
            'note' => $details['note'] ?? null,
            'uploaded_by' => $uploader->id,
        ]);

        // A new version always goes back to the client for review.
        $deliverable->update([
            'status' => DeliverableStatus::Pending,
            'decided_by' => null,
            'decided_at' => null,
            'decision_note' => null,
        ]);

        return $version->setRelation('deliverable', $deliverable);
    }
}
