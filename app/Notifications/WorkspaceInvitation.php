<?php

namespace App\Notifications;

use App\Models\Invitation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class WorkspaceInvitation extends Notification implements ShouldQueue
{
    use Queueable;

    /** The plain token only lives in this queued message and the email it sends. */
    public function __construct(public Invitation $invitation, public string $token) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $invitation = $this->invitation;
        $workspace = $invitation->workspace->name;
        $inviter = $invitation->inviter?->name ?? $workspace;
        $project = $invitation->project?->name;

        return (new MailMessage)
            ->subject("{$inviter} invited you to {$workspace} on ClientNest")
            ->greeting('Hi,')
            ->line($project
                ? "{$inviter} invited you to review “{$project}” with {$workspace}."
                : "{$inviter} invited you to join {$workspace} as ".str($invitation->role->label())->lower().'.')
            ->line('ClientNest is where you see each version of the work, pin feedback on it and approve it.')
            ->action('Accept invitation', route('invitations.show', $this->token))
            ->line('This link works for '.Invitation::VALID_FOR_DAYS.' days. If you weren’t expecting it, you can ignore this email.');
    }
}
