<?php

namespace App\Actions;

use App\Models\Activity;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Adds the user to the invited workspace (and project), and makes it their current workspace. */
class AcceptInvitation
{
    public function handle(Invitation $invitation, User $user): void
    {
        DB::transaction(function () use ($invitation, $user) {
            $invitation = Invitation::whereKey($invitation->id)->lockForUpdate()->firstOrFail();
            abort_unless($invitation->isPending(), 410);

            $workspace = $invitation->workspace;

            // Someone already in the workspace keeps the role they have.
            if (! $user->belongsToWorkspace($workspace)) {
                $workspace->addMember($user, $invitation->role);
            }

            if ($project = $invitation->project) {
                $project->members()->syncWithoutDetaching([$user->id]);
                Activity::record('member.joined', $project, $user, ['name' => $user->name], $user);
            }

            $invitation->forceFill(['accepted_at' => now(), 'accepted_by' => $user->id])->save();
            $user->switchWorkspace($workspace);
        });
    }
}
