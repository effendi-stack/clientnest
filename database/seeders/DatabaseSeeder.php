<?php

namespace Database\Seeders;

use App\Actions\DecideDeliverable;
use App\Actions\InviteToWorkspace;
use App\Actions\MarkInvoicePaid;
use App\Actions\SaveInvoice;
use App\Actions\SendInvoice;
use App\Actions\UploadDeliverableVersion;
use App\Enums\DeliverableStatus;
use App\Enums\WorkspaceRole;
use App\Events\DeliverableChanged;
use App\Models\Activity;
use App\Models\Client;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;

/**
 * Demo data for local development and the public demo.
 * Every demo account uses the password "password".
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Model::unguarded(function () {
            $admin = User::factory()->create(['name' => 'Nadia Hassan', 'email' => 'admin@clientnest.test']);
            $member = User::factory()->create(['name' => 'Hafiz Rahman', 'email' => 'member@clientnest.test']);
            $clientUser = User::factory()->create(['name' => 'Aisyah Rahman', 'email' => 'client@clientnest.test']);

            $studio = Workspace::create(['name' => 'Studio Lantern', 'owner_id' => $admin->id]);
            $studio->addMember($admin, WorkspaceRole::Admin);
            $studio->addMember($member, WorkspaceRole::Member);
            $studio->addMember($clientUser, WorkspaceRole::Client);

            $clients = collect([
                ['Kopi Hartal', 'Aisyah Rahman', 'aisyah@kopihartal.test'],
                ['Seri Wangi Florist', 'Mei Ling Tan', 'meiling@seriwangi.test'],
                ['Gerak Fitness', 'Arjun Nair', 'arjun@gerakfitness.test'],
                ['Tenun Studio', 'Farah Idris', 'farah@tenun.test'],
                ['Kasut Lab', 'Daniel Wong', 'daniel@kasutlab.test'],
            ])->mapWithKeys(fn ($c) => [$c[0] => Client::create([
                'workspace_id' => $studio->id, 'name' => $c[0], 'contact_name' => $c[1], 'contact_email' => $c[2],
            ])]);

            $projects = [
                ['Homepage redesign', 'Kopi Hartal', 'review', 3, 18500, 'A warmer homepage that sells the new single-origin range and makes online ordering obvious.', true],
                ['Menu and signage', 'Kopi Hartal', 'done', -40, 4200, 'Printed menu boards and window signage for the Bangsar outlet.', true],
                ['Brand refresh', 'Seri Wangi Florist', 'in_progress', 12, 12000, 'New logo, colours and packaging stickers ahead of Hari Raya orders.', false],
                ['Website care plan', 'Seri Wangi Florist', 'in_progress', 160, 7200, 'Monthly updates, seasonal banners and performance checks.', false],
                ['Mobile app UI', 'Gerak Fitness', 'planning', 45, 42000, 'Class booking app for iOS and Android. Starting with booking and membership.', false],
                ['Investor deck', 'Gerak Fitness', 'review', -2, 6500, 'Series A deck: story, traction slides and a clean financial summary.', false],
                ['Product launch site', 'Tenun Studio', 'done', -18, 9800, 'One-page launch site for the songket-inspired homeware line.', false],
                ['Packaging system', 'Tenun Studio', 'planning', 70, 21000, 'Box, tag and tissue designs that work across six product sizes.', false],
                ['E-commerce revamp', 'Kasut Lab', 'in_progress', 9, 36000, 'Faster product pages, a size guide and a simpler checkout.', false],
            ];

            $byName = [];
            foreach ($projects as [$name, $client, $status, $dueInDays, $budget, $brief, $clientCanSee]) {
                $project = $byName[$name] = Project::create([
                    'workspace_id' => $studio->id,
                    'client_id' => $clients[$client]->id,
                    'created_by' => $admin->id,
                    'name' => $name,
                    'description' => $brief,
                    'status' => $status,
                    'due_date' => today()->addDays($dueInDays),
                    'budget_cents' => $budget * 100,
                ]);

                $project->members()->attach(array_filter([
                    $admin->id,
                    $status !== 'planning' ? $member->id : null,
                    $clientCanSee ? $clientUser->id : null,
                ]));
            }

            $this->seedDesigns($studio, $byName, $admin, $member, $clientUser);
            $this->seedInvoices($studio, $byName, $admin, $clientUser);

            // A second agency where Nadia freelances as a team member: shows the workspace switcher.
            $partnerOwner = User::factory()->create(['name' => 'Lim Wei Jie', 'email' => 'weijie@riverside.test']);
            $riverside = Workspace::create(['name' => 'Riverside Creative', 'owner_id' => $partnerOwner->id]);
            $riverside->addMember($partnerOwner, WorkspaceRole::Admin);
            $riverside->addMember($admin, WorkspaceRole::Member);
            $harbour = Client::create(['workspace_id' => $riverside->id, 'name' => 'Harbour Bakehouse', 'contact_name' => 'Siti Aminah']);
            Project::create([
                'workspace_id' => $riverside->id, 'client_id' => $harbour->id, 'created_by' => $partnerOwner->id,
                'name' => 'Bakery rebrand', 'status' => 'in_progress', 'due_date' => today()->addDays(20), 'budget_cents' => 1450000,
                'description' => 'Fresh identity and shopfront for the Penang flagship.',
            ])->members()->attach([$partnerOwner->id, $admin->id]);

            foreach ([$admin, $member, $clientUser, $partnerOwner] as $user) {
                $user->forceFill(['current_workspace_id' => $user->is($partnerOwner) ? $riverside->id : $studio->id])->save();
            }
        });
    }

    /**
     * Designs with a believable history: uploads, a round of changes, approvals.
     *
     * @param  array<string, Project>  $projects
     */
    private function seedDesigns(Workspace $studio, array $projects, User $admin, User $member, User $client): void
    {
        Notification::fake(); // no demo emails while seeding
        Event::fake([DeliverableChanged::class]); // nobody is watching live during a seed

        // Real web pages for the fictional client brands, rendered by `npm run designs:render`
        // (sources in resources/designs/sites). One image per version, in order.
        $designs = base_path('database/seeders/designs');
        $anchors = json_decode((string) file_get_contents("{$designs}/pins.json"), true);
        $files = [
            'Homepage' => ['kopi-hartal-home-v1.jpg', 'kopi-hartal-home-v2.jpg'],
            'Order page' => ['kopi-hartal-order-v1.jpg'],
            'Website mock-up' => ['seri-wangi-home-v1.jpg', 'seri-wangi-home-v2.jpg'],
            'Cover and traction' => ['gerak-deck-v1.jpg'],
            'Product page' => ['kasut-lab-product-v1.jpg'],
        ];

        // [project, title, client brand, [[version note, decision, decision note, days ago]...], team note]
        $stories = [
            ['Homepage redesign', 'Homepage', 'Kopi Hartal', [
                [null, DeliverableStatus::ChangesRequested, 'Love the colours. The logo feels small next to the headline, could it be bigger? And the main photo should show the new single-origin bags.', 6],
                ['Made the logo larger and swapped in the single-origin photo.', null, null, 1],
            ], 'First look at the new homepage. Start with the top section.'],
            ['Homepage redesign', 'Order page', 'Kopi Hartal', [
                [null, DeliverableStatus::Approved, null, 4],
            ], null],
            ['Brand refresh', 'Website mock-up', 'Seri Wangi Florist', [
                [null, DeliverableStatus::ChangesRequested, 'Can we try a softer pink? This one is a bit loud for wedding clients.', 9],
                ['Softer pink across buttons and highlights.', DeliverableStatus::Approved, null, 5],
            ], null],
            ['Investor deck', 'Cover and traction', 'Gerak Fitness', [
                [null, null, null, 2],
            ], 'Cover slide and the traction page. Numbers are from the October report.'],
            ['E-commerce revamp', 'Product page', 'Kasut Lab', [
                [null, null, null, 3],
            ], null],
        ];

        // Pinned feedback per "title|round": [anchor, author, comment, resolved?, [reply author, reply]?]
        // The anchor is a data-pin element on the page, so each pin sits on the thing it talks about.
        $pins = [
            'Homepage|0' => [
                ['logo', $client, 'The logo gets a bit lost up here. Can it be bigger?', true, [$member, 'Bumping it up in the next version.']],
                ['hero-photo', $client, 'Could this show the new single-origin bags instead?', true, null],
            ],
            'Homepage|1' => [
                ['headline', $client, 'Much better! Could the headline say "Single origin, roasted in KL"?', false, [$admin, 'Yes, easy change. We will add it once the rest is signed off.']],
            ],
            'Website mock-up|0' => [
                ['cta', $client, 'This pink feels loud for wedding clients.', true, null],
            ],
            'Cover and traction|0' => [
                ['q3', $client, 'Can we double-check the Q3 number with our finance team before this goes out?', false, null],
            ],
            'Product page|0' => [
                ['size-guide', $member, 'Should the size guide open in a drawer so people keep their place?', false, [$admin, 'Agreed, a drawer. I will mock it up for the next round.']],
            ],
        ];

        $base = now(); // every story date is measured from the real "now"
        $upload = app(UploadDeliverableVersion::class);
        $decide = app(DecideDeliverable::class);
        Auth::login($admin); // uploads run inside Studio Lantern, like a real request
        $admin->switchWorkspace($studio);

        foreach ($stories as [$projectName, $title, $brand, $rounds, $teamNote]) {
            $project = $projects[$projectName];
            $deliverable = null;

            foreach ($rounds as $i => [$note, $decision, $decisionNote, $daysAgo]) {
                Carbon::setTestNow($base->copy()->subDays($daysAgo)->setTime(10, 15));

                $name = $files[$title][$i];
                $tmp = tempnam(sys_get_temp_dir(), 'design');
                copy("{$designs}/{$name}", $tmp);
                $file = new UploadedFile($tmp, $name, 'image/jpeg', null, true);

                $uploader = $i % 2 === 0 ? $member : $admin;
                $version = $upload->handle($project, $uploader, $file, $deliverable, ['title' => $title, 'description' => $teamNote, 'note' => $note]);
                $deliverable = $version->deliverable;

                foreach ($pins["{$title}|{$i}"] ?? [] as $n => [$anchor, $author, $body, $resolved, $reply]) {
                    [$x, $y] = $anchors[$name][$anchor];
                    Carbon::setTestNow($base->copy()->subDays($daysAgo)->setTime(13, 5 + $n * 7));
                    $pin = $deliverable->comments()->create([
                        'deliverable_version_id' => $version->id, 'user_id' => $author->id, 'body' => $body,
                        'pin_x' => $x, 'pin_y' => $y, 'pin_number' => $n + 1,
                    ]);
                    Activity::record('comment.added', $project, $deliverable, [
                        'title' => $title, 'version' => $version->number, 'pin' => $n + 1, 'excerpt' => $body,
                    ], $author);
                    if ($reply) {
                        Carbon::setTestNow(now()->addMinutes(40));
                        $deliverable->comments()->create([
                            'deliverable_version_id' => $version->id, 'user_id' => $reply[0]->id, 'parent_id' => $pin->id, 'body' => $reply[1],
                        ]);
                    }
                    if ($resolved) {
                        // Resolved by the team when the next version went up.
                        $pin->forceFill(['resolved_at' => $base->copy()->subDays($rounds[$i + 1][3] ?? 0)->setTime(10, 20), 'resolved_by' => $member->id])->save();
                    }
                }

                if ($decision) {
                    Carbon::setTestNow(now()->addHours(5));
                    $decide->handle($deliverable->fresh(), $client, $decision, $decisionNote);
                }
            }
        }

        Carbon::setTestNow();
        Auth::logout();
        Activity::query()->withoutGlobalScopes()->whereNull('user_id')->delete();
    }

    /**
     * One invoice in every state: paid by card, paid by bank transfer, open, overdue, draft.
     * Built with the real actions, so numbers, totals and history are exactly as in the app.
     *
     * @param  array<string, Project>  $projects
     */
    private function seedInvoices(Workspace $studio, array $projects, User $admin, User $client): void
    {
        Notification::fake();
        Auth::login($admin);
        $admin->switchWorkspace($studio);
        $base = now();

        // [project, lines [description, qty, RM], SST?, sent days ago, terms in days, paid: [days ago, via, by]|null, notes]
        $invoices = [
            // Six months of earlier work, all paid: gives the dashboard's revenue chart a real history.
            ['Product launch site', [['Discovery and wireframes', 1, 2900]], true, 165, 14, [154, 'bank_transfer', $admin], null],
            ['Website care plan', [['Care plan, July', 1, 600]], false, 150, 14, [141, 'card', $admin], null],
            ['Menu and signage', [['Deposit: 50% of menu and signage', 1, 2100]], false, 128, 14, [120, 'card', $client], null],
            ['Website care plan', [['Care plan, August', 1, 600], ['Merdeka campaign banners', 4, 180]], false, 120, 14, [112, 'card', $admin], null],
            ['Brand refresh', [['Brand workshop and moodboards', 1, 3200]], true, 98, 14, [86, 'bank_transfer', $admin], null],
            ['Website care plan', [['Care plan, September', 1, 600]], false, 90, 14, [83, 'card', $admin], null],
            ['Product launch site', [['Design and build, milestone 1', 1, 3400]], true, 74, 14, [63, 'bank_transfer', $admin], null],
            ['Website care plan', [['Care plan, October', 1, 600], ['Deepavali banners', 3, 180]], false, 60, 14, [52, 'card', $admin], null],
            ['Menu and signage', [['Menu board design (3 boards)', 3, 650], ['Window signage, two sizes', 1, 1100], ['Print supervision', 2.5, 120]], false, 50, 14, [45, 'card', $client], null],
            ['Product launch site', [['One-page launch site design and build', 1, 7800], ['Product photography retouching', 24, 45]], true, 30, 14, [22, 'bank_transfer', $admin], null],
            ['Investor deck', [['Deck story and structure workshop', 1, 1500], ['Slide design, 18 slides', 18, 220], ['Financial summary charts', 4, 180]], false, 28, 14, null, null],
            ['Brand refresh', [['Deposit: 40% of brand refresh', 1, 4800]], true, 12, 7, [5, 'bank_transfer', $admin], null],
            ['Homepage redesign', [['Deposit: 50% of homepage redesign', 1, 9250]], true, 2, 14, null, 'Bank transfer to Maybank 5140 1234 5678 (Studio Lantern Sdn Bhd), or pay by card with the button on this page.'],
        ];

        foreach ($invoices as [$projectName, $lines, $sst, $sentDaysAgo, $terms, $paid, $notes]) {
            Carbon::setTestNow($base->copy()->subDays($sentDaysAgo)->setTime(9, 30));
            $invoice = app(SaveInvoice::class)->handle($admin, [
                'project_id' => $projects[$projectName]->id,
                'issue_date' => today()->toDateString(),
                'due_date' => today()->addDays($terms)->toDateString(),
                'tax_rate_bp' => $sst ? 800 : 0,
                'notes' => $notes,
                'items' => array_map(fn ($l) => ['description' => $l[0], 'quantity' => (string) $l[1], 'unit_cents' => $l[2] * 100], $lines),
            ]);
            $invoice = app(SendInvoice::class)->handle($invoice, $admin);

            if ($paid) {
                [$daysAgo, $via, $by] = $paid;
                Carbon::setTestNow($base->copy()->subDays($daysAgo)->setTime(15, 40));
                app(MarkInvoicePaid::class)->handle($invoice, $via, $by, $via === 'card' ? 'pi_demo_'.$invoice->id : null);
            }
        }

        Carbon::setTestNow($base->copy()->subHours(3));
        app(SaveInvoice::class)->handle($admin, [
            'project_id' => $projects['E-commerce revamp']->id,
            'issue_date' => today()->toDateString(),
            'due_date' => today()->addDays(14)->toDateString(),
            'tax_rate_bp' => 800,
            'notes' => null,
            'items' => [
                ['description' => 'Milestone 1: product page and size guide designs', 'quantity' => '1', 'unit_cents' => 1200000],
                ['description' => 'Usability testing sessions', 'quantity' => '3', 'unit_cents' => 85000],
            ],
        ]);

        // One invitation still waiting, so the Team page has something to show.
        Carbon::setTestNow($base->copy()->subDay());
        app(InviteToWorkspace::class)->handle($studio, $admin, 'farid@gerakfitness.my', WorkspaceRole::Client, $projects['Investor deck']);

        Carbon::setTestNow();
        Auth::logout();
    }
}
