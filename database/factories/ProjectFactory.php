<?php

namespace Database\Factories;

use App\Enums\ProjectStatus;
use App\Models\Client;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Project> */
class ProjectFactory extends Factory
{
    public function definition(): array
    {
        return [
            'client_id' => Client::factory(),
            'workspace_id' => fn (array $attributes) => Client::withoutGlobalScopes()->find($attributes['client_id'])->workspace_id,
            'name' => fake()->randomElement(['Homepage redesign', 'Brand refresh', 'Mobile app UI', 'Annual report', 'Launch campaign']),
            'description' => fake()->sentence(12),
            'status' => fake()->randomElement(ProjectStatus::cases()),
            'due_date' => fake()->dateTimeBetween('-1 week', '+2 months')->format('Y-m-d'),
            'budget_cents' => fake()->numberBetween(30, 400) * 10000,
        ];
    }
}
