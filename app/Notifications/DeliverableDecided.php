<?php

namespace App\Notifications;

use App\Enums\DeliverableStatus;
use App\Models\Deliverable;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class DeliverableDecided extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Deliverable $deliverable,
        public User $decider,
        public ?int $versionNumber,
    ) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $project = $this->deliverable->project()->withoutGlobalScopes()->first();
        $label = "{$this->deliverable->title} v{$this->versionNumber}";
        $approved = $this->deliverable->status === DeliverableStatus::Approved;

        $mail = (new MailMessage)
            ->subject($approved ? "{$label} was approved" : "Changes requested on {$label}")
            ->greeting('Hi '.str($notifiable->name)->before(' ').',')
            ->line($approved
                ? "{$this->decider->name} approved {$label} for {$project->name}."
                : "{$this->decider->name} requested changes on {$label} for {$project->name}.");

        if ($this->deliverable->decision_note) {
            $mail->line("“{$this->deliverable->decision_note}”");
        }

        return $mail->action('Open the design', route('projects.deliverables.show', [$project->id, $this->deliverable->id]));
    }
}
