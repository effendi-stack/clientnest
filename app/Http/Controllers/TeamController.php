<?php

namespace App\Http\Controllers;

use App\Actions\InviteToWorkspace;
use App\Enums\WorkspaceRole;
use App\Models\Invitation;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** The people in a workspace, and the invitations waiting to be accepted. */
class TeamController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->currentRole()?->isStaff(), 403);
        $workspace = $user->currentWorkspace;
        $isAdmin = $user->currentRole() === WorkspaceRole::Admin;

        return Inertia::render('team/index', [
            'members' => $workspace->members()->orderBy('name')->get()->map(fn (User $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'email' => $m->email,
                'role' => $m->pivot->role->value,
                'joined_at' => $m->pivot->created_at?->toIso8601String(),
            ]),
            'invitations' => $isAdmin
                ? Invitation::where('workspace_id', $workspace->id)->pending()->with(['inviter:id,name', 'project:id,name'])->latest()->get()
                    ->map(fn (Invitation $i) => [
                        'id' => $i->id,
                        'email' => $i->email,
                        'role' => $i->role->value,
                        'project' => $i->project?->name,
                        'invited_by' => $i->inviter?->name,
                        'expires_at' => $i->expires_at->toDateString(),
                    ])
                : [],
            'projects' => $isAdmin ? Project::orderBy('name')->get(['id', 'name']) : [],
            'canInvite' => $isAdmin,
        ]);
    }

    public function invite(Request $request, InviteToWorkspace $invite): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->currentRole() === WorkspaceRole::Admin, 403);
        $workspace = $user->currentWorkspace;

        $validated = $request->validate([
            'email' => [
                'required', 'email', 'max:255',
                function ($attribute, $value, $fail) use ($workspace) {
                    if ($workspace->members()->where('email', strtolower(trim($value)))->exists()) {
                        $fail('That person is already in this workspace. Add them to a project from its People list.');
                    }
                },
            ],
            'role' => ['required', Rule::enum(WorkspaceRole::class)],
            'project_id' => ['nullable', 'integer', Rule::exists('projects', 'id')->where('workspace_id', $workspace->id)],
        ], [
            'email.required' => 'Enter the email address to send the invitation to.',
            'email.email' => 'Enter a full email address, like name@company.com.',
            'project_id.exists' => 'Choose a project in this workspace.',
        ]);

        $invite->handle(
            $workspace,
            $user,
            $validated['email'],
            WorkspaceRole::from($validated['role']),
            isset($validated['project_id']) ? Project::find($validated['project_id']) : null,
        );

        return back()->with('success', "Invitation sent to {$validated['email']}.");
    }

    public function resend(Request $request, Invitation $invitation, InviteToWorkspace $invite): RedirectResponse
    {
        $this->authorizeAdminOf($request, $invitation);

        $invite->handle($invitation->workspace, $request->user(), $invitation->email, $invitation->role, $invitation->project);

        return back()->with('success', "Invitation sent again to {$invitation->email}.");
    }

    public function revoke(Request $request, Invitation $invitation): RedirectResponse
    {
        $this->authorizeAdminOf($request, $invitation);

        $invitation->delete();

        return back()->with('success', "Invitation to {$invitation->email} cancelled. The link no longer works.");
    }

    private function authorizeAdminOf(Request $request, Invitation $invitation): void
    {
        $user = $request->user();
        // Another workspace's invitation looks the same as one that doesn't exist.
        abort_unless($invitation->workspace_id === $user->current_workspace_id && $invitation->accepted_at === null, 404);
        abort_unless($user->currentRole() === WorkspaceRole::Admin, 403);
    }
}
