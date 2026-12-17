<?php

namespace App\Http\Controllers;

use App\Actions\AcceptInvitation;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

/** The page behind the link in an invitation email, for new and existing users. */
class InvitationController extends Controller
{
    public function show(Request $request, string $token): Response
    {
        $invitation = Invitation::findByToken($token);
        $user = $request->user();

        if ($invitation?->isPending() && ! $user) {
            // After logging in, come back here to accept.
            $request->session()->put('url.intended', route('invitations.show', $token));
        }

        return Inertia::render('auth/invitation', [
            'token' => $token,
            'state' => match (true) {
                $invitation === null => 'invalid',
                $invitation->accepted_at !== null => 'used',
                ! $invitation->isPending() => 'expired',
                default => 'pending',
            },
            'invitation' => $invitation ? [
                'email' => $invitation->email,
                'workspace' => $invitation->workspace->name,
                'inviter' => $invitation->inviter?->name,
                'role' => $invitation->role->label(),
                'project' => $invitation->project?->name,
            ] : null,
            'signedInAs' => $user?->email,
            'accountExists' => $invitation && ! $user && User::where('email', $invitation->email)->exists(),
        ]);
    }

    /** A signed-in user accepts with the account they're using. */
    public function accept(Request $request, string $token, AcceptInvitation $accept): RedirectResponse
    {
        $invitation = $this->pendingOrFail($token);
        $user = $request->user();

        if (strcasecmp($user->email, $invitation->email) !== 0) {
            return back()->with('error', "This invitation is for {$invitation->email}. Log out, then open the link again.");
        }

        $accept->handle($invitation, $user);

        return $this->welcome($invitation);
    }

    /** Someone new creates their account straight from the invitation. */
    public function register(Request $request, string $token, AcceptInvitation $accept): RedirectResponse
    {
        $invitation = $this->pendingOrFail($token);

        if (User::where('email', $invitation->email)->exists()) {
            return to_route('login')->with('info', 'You already have an account. Log in to accept the invitation.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ], ['name.required' => 'Enter your name so the team knows who you are.']);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $invitation->email,
            'password' => Hash::make($validated['password']),
        ]);
        // Opening the link proves they own the address.
        $user->forceFill(['email_verified_at' => now()])->save();

        event(new Registered($user));
        $accept->handle($invitation, $user);
        Auth::login($user);
        $request->session()->regenerate();

        return $this->welcome($invitation);
    }

    private function pendingOrFail(string $token): Invitation
    {
        $invitation = Invitation::findByToken($token);
        abort_unless($invitation?->isPending(), 404);

        return $invitation;
    }

    private function welcome(Invitation $invitation): RedirectResponse
    {
        $message = "Welcome to {$invitation->workspace->name}.";

        return $invitation->project_id
            ? to_route('projects.show', $invitation->project_id)->with('success', $message)
            : to_route('dashboard')->with('success', $message);
    }
}
