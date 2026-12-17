<?php

namespace Database\Seeders;

use App\Enums\WorkspaceRole;
use App\Models\Client;
use App\Models\Project;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;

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

            foreach ($projects as [$name, $client, $status, $dueInDays, $budget, $brief, $clientCanSee]) {
                $project = Project::create([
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
}
