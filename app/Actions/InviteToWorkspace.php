<?php

namespace App\Actions;

use App\Enums\WorkspaceRole;
use App\Models\Invitation;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use App\Notifications\WorkspaceInvitation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

/** Emails someone a link to join a workspace, replacing any earlier invitation to the same address. */
class InviteToWorkspace
{
    public function handle(Workspace $workspace, User $inviter, string $email, WorkspaceRole $role, ?Project $project = null): Invitation
    {
        $email = Str::lower(trim($email));
        $token = Str::random(48);

        $invitation = DB::transaction(function () use ($workspace, $inviter, $email, $role, $project, $token) {
            Invitation::where('workspace_id', $workspace->id)->where('email', $email)->whereNull('accepted_at')->delete();

            return Invitation::create([
                'workspace_id' => $workspace->id,
                'email' => $email,
                'role' => $role,
                'project_id' => $project?->id,
                'token_hash' => Invitation::hashToken($token),
                'invited_by' => $inviter->id,
                'expires_at' => now()->addDays(Invitation::VALID_FOR_DAYS),
            ]);
        });

        Notification::route('mail', $email)->notify(new WorkspaceInvitation($invitation, $token));

        return $invitation;
    }
}
