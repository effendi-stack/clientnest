<?php

namespace App\Policies;

use App\Enums\WorkspaceRole;
use App\Models\Project;
use App\Models\User;

/**
 * Projects are already limited to the current workspace by BelongsToWorkspace.
 * This policy decides what each role may do inside it.
 */
class ProjectPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->currentRole() !== null;
    }

    public function view(User $user, Project $project): bool
    {
        if ($project->workspace_id !== $user->current_workspace_id) {
            return false;
        }

        return $user->currentRole()?->isStaff()
            || $project->members()->whereKey($user->id)->exists();
    }

    public function create(User $user): bool
    {
        return (bool) $user->currentRole()?->isStaff();
    }

    public function update(User $user, Project $project): bool
    {
        return $project->workspace_id === $user->current_workspace_id && $this->create($user);
    }

    public function delete(User $user, Project $project): bool
    {
        return $project->workspace_id === $user->current_workspace_id
            && $user->currentRole() === WorkspaceRole::Admin;
    }
}
