<?php

namespace App\Actions;

use App\Enums\DeliverableStatus;
use App\Events\DeliverableChanged;
use App\Models\Activity;
use App\Models\Deliverable;
use App\Models\User;
use App\Notifications\DeliverableDecided;
use Illuminate\Support\Facades\Notification;

/** Records the client's decision on the latest version and tells the agency team. */
class DecideDeliverable
{
    public function handle(Deliverable $deliverable, User $decider, DeliverableStatus $decision, ?string $note = null): void
    {
        $deliverable->update([
            'status' => $decision,
            'decided_by' => $decider->id,
            'decided_at' => now(),
            'decision_note' => $note,
        ]);

        $version = $deliverable->latestVersion()->value('number');
        $project = $deliverable->project;

        Activity::record(
            $decision === DeliverableStatus::Approved ? 'deliverable.approved' : 'deliverable.changes_requested',
            $project,
            $deliverable,
            ['title' => $deliverable->title, 'version' => $version, 'note' => $note],
            $decider,
        );

        $team = $project->members()
            ->whereKeyNot($decider->id)
            ->get()
            ->filter(fn (User $member) => $member->roleIn($project->workspace_id)?->isStaff());

        DeliverableChanged::dispatch($deliverable->id, 'decision', $decider->id, $decider->name);

        Notification::send($team, new DeliverableDecided($deliverable, $decider, $version));
    }
}
