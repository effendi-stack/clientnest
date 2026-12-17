<?php

namespace App\Policies;

use App\Enums\WorkspaceRole;
use App\Models\Deliverable;
use App\Models\User;

class DeliverablePolicy
{
    public function view(User $user, Deliverable $deliverable): bool
    {
        return $user->can('view', $deliverable->project);
    }

    /** Uploading designs and new versions is agency work. */
    public function upload(User $user, Deliverable $deliverable): bool
    {
        return $user->can('update', $deliverable->project);
    }

    /**
     * Approving or requesting changes is the client's call. Admins can also record a
     * decision on the client's behalf (for example after a call or a meeting).
     */
    public function decide(User $user, Deliverable $deliverable): bool
    {
        if (! $this->view($user, $deliverable)) {
            return false;
        }

        return match ($user->currentRole()) {
            WorkspaceRole::Admin => true,
            WorkspaceRole::Client => $deliverable->project->members()->whereKey($user->id)->exists(),
            default => false,
        };
    }
}
