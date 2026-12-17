<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Tells everyone looking at a design that something changed (a comment, a new version,
 * a decision). Browsers then reload just the parts of the page that changed.
 *
 * Queued, so a slow or offline websocket server never slows down or breaks the request.
 */
class DeliverableChanged implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /** @param 'comment.added'|'comment.replied'|'comment.resolved'|'comment.reopened'|'comment.deleted'|'version'|'decision' $what */
    public function __construct(
        public int $deliverableId,
        public string $what,
        public ?int $byUserId,
        public ?string $byName = null,
    ) {}

    public function broadcastOn(): array
    {
        return [new PresenceChannel("deliverables.{$this->deliverableId}")];
    }

    public function broadcastAs(): string
    {
        return 'deliverable.changed';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return ['what' => $this->what, 'by' => ['id' => $this->byUserId, 'name' => $this->byName]];
    }
}
