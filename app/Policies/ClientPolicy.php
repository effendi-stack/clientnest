<?php

namespace App\Policies;

use App\Enums\WorkspaceRole;
use App\Models\Client;
use App\Models\User;

class ClientPolicy
{
    public function viewAny(User $user): bool
    {
        return (bool) $user->currentRole()?->isStaff();
    }

    public function create(User $user): bool
    {
        return (bool) $user->currentRole()?->isStaff();
    }

    public function update(User $user, Client $client): bool
    {
        return $client->workspace_id === $user->current_workspace_id && $this->create($user);
    }

    public function delete(User $user, Client $client): bool
    {
        return $client->workspace_id === $user->current_workspace_id
            && $user->currentRole() === WorkspaceRole::Admin;
    }
}
