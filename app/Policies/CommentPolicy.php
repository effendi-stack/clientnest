<?php

namespace App\Policies;

use App\Enums\WorkspaceRole;
use App\Models\Comment;
use App\Models\User;

class CommentPolicy
{
    /** Anyone who can see a design can comment on it. */
    public function create(User $user, Comment $comment): bool
    {
        return $user->can('view', $comment->deliverable);
    }

    /** Agency staff, or the person who raised it, can mark feedback as done. */
    public function resolve(User $user, Comment $comment): bool
    {
        return $user->can('view', $comment->deliverable)
            && ($user->currentRole()?->isStaff() || $comment->user_id === $user->id);
    }

    public function delete(User $user, Comment $comment): bool
    {
        return $comment->user_id === $user->id || $user->currentRole() === WorkspaceRole::Admin;
    }
}
