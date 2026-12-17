<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Makes sure a signed-in user is always working inside a workspace they belong to.
 * Covers removed memberships and accounts created before workspaces existed.
 */
class EnsureCurrentWorkspace
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && ($user->current_workspace_id === null || $user->currentRole() === null)) {
            $fallback = $user->workspaces()->oldest('workspace_user.created_at')->first();

            $fallback ? $user->switchWorkspace($fallback) : $user->createPersonalWorkspace();
        }

        return $next($request);
    }
}
