<?php

namespace App\Http\Controllers;

use App\Events\DeliverableChanged;
use App\Models\Activity;
use App\Models\Comment;
use App\Models\Deliverable;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CommentController extends Controller
{
    public function store(Request $request, Project $project, Deliverable $deliverable): RedirectResponse
    {
        $this->authorize('view', $deliverable);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
            'version_id' => ['required', 'integer', Rule::exists('deliverable_versions', 'id')->where('deliverable_id', $deliverable->id)],
            'parent_id' => [
                'nullable', 'integer',
                Rule::exists('comments', 'id')->where('deliverable_id', $deliverable->id)->whereNull('parent_id'),
            ],
            'pin_x' => ['nullable', 'required_with:pin_y', 'numeric', 'between:0,1'],
            'pin_y' => ['nullable', 'required_with:pin_x', 'numeric', 'between:0,1'],
        ], [
            'body.required' => 'Write a comment first.',
            'pin_x.between' => 'Place the pin on the design.',
            'pin_y.between' => 'Place the pin on the design.',
        ]);

        $isReply = ! empty($validated['parent_id']);
        $isPin = ! $isReply && isset($validated['pin_x']);

        $comment = DB::transaction(function () use ($deliverable, $validated, $request, $isReply, $isPin) {
            // Lock the deliverable so two pins placed at once can't share a number.
            Deliverable::whereKey($deliverable->id)->lockForUpdate()->first();

            return $deliverable->comments()->create([
                'deliverable_version_id' => $isReply
                    ? Comment::find($validated['parent_id'])->deliverable_version_id
                    : $validated['version_id'],
                'user_id' => $request->user()->id,
                'parent_id' => $validated['parent_id'] ?? null,
                'body' => $validated['body'],
                'pin_x' => $isPin ? $validated['pin_x'] : null,
                'pin_y' => $isPin ? $validated['pin_y'] : null,
                'pin_number' => $isPin
                    ? (int) Comment::where('deliverable_version_id', $validated['version_id'])->max('pin_number') + 1
                    : null,
            ]);
        });

        if (! $isReply) {
            Activity::record('comment.added', $project, $deliverable, [
                'title' => $deliverable->title,
                'version' => $comment->version->number,
                'pin' => $comment->pin_number,
                'excerpt' => str($comment->body)->limit(120)->toString(),
            ]);
        }

        $this->announce($request, $deliverable, $isReply ? 'comment.replied' : 'comment.added');

        return back()->with('success', match (true) {
            $isReply => 'Reply posted.',
            $isPin => "Comment {$comment->pin_number} pinned.",
            default => 'Comment posted.',
        });
    }

    public function resolve(Request $request, Project $project, Deliverable $deliverable, Comment $comment): RedirectResponse
    {
        abort_unless($comment->deliverable_id === $deliverable->id && $comment->parent_id === null, 404);
        $this->authorize('resolve', $comment);

        $resolved = $comment->resolved_at === null;
        $comment->update([
            'resolved_at' => $resolved ? now() : null,
            'resolved_by' => $resolved ? $request->user()->id : null,
        ]);

        $this->announce($request, $deliverable, $resolved ? 'comment.resolved' : 'comment.reopened');

        return back()->with('success', $resolved ? 'Marked as resolved.' : 'Reopened.');
    }

    public function destroy(Request $request, Project $project, Deliverable $deliverable, Comment $comment): RedirectResponse
    {
        abort_unless($comment->deliverable_id === $deliverable->id, 404);
        $this->authorize('delete', $comment);

        $comment->delete();
        $this->announce($request, $deliverable, 'comment.deleted');

        return back()->with('success', 'Comment deleted.');
    }

    private function announce(Request $request, Deliverable $deliverable, string $what): void
    {
        DeliverableChanged::dispatch($deliverable->id, $what, $request->user()->id, $request->user()->name);
    }
}
