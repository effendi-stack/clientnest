<?php

use App\Models\Deliverable;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
});

/*
 * Presence channel for one design: live updates plus "who's looking at this now".
 * The workspace scope applies to the binding, so other workspaces can't even resolve it.
 */
Broadcast::channel('deliverables.{deliverable}', function (User $user, Deliverable $deliverable) {
    if (! $user->can('view', $deliverable)) {
        return false;
    }

    return ['id' => $user->id, 'name' => $user->name, 'role' => $user->currentRole()?->value];
});
