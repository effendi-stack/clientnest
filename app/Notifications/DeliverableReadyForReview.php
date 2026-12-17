<?php

namespace App\Notifications;

use App\Models\Deliverable;
use App\Models\DeliverableVersion;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class DeliverableReadyForReview extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Deliverable $deliverable,
        public DeliverableVersion $version,
        public User $uploader,
    ) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $project = $this->deliverable->project()->withoutGlobalScopes()->first();
        $label = "{$this->deliverable->title} v{$this->version->number}";

        return (new MailMessage)
            ->subject("{$label} is ready for your review")
            ->greeting('Hi '.str($notifiable->name)->before(' ').',')
            ->line("{$this->uploader->name} uploaded {$label} for {$project->name}.")
            ->when($this->version->note, fn (MailMessage $mail) => $mail->line("Their note: “{$this->version->note}”"))
            ->action('Review the design', route('projects.deliverables.show', [$project->id, $this->deliverable->id]))
            ->line('You can approve it or request changes from the same page.');
    }
}
