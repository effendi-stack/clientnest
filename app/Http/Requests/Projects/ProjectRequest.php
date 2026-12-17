<?php

namespace App\Http\Requests\Projects;

use App\Enums\ProjectStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Shared by create and update; authorisation runs in the controller through ProjectPolicy. */
class ProjectRequest extends FormRequest
{
    public function rules(): array
    {
        $workspaceId = $this->user()->current_workspace_id;

        return [
            'name' => ['required', 'string', 'max:120'],
            'client_id' => ['required', 'integer', Rule::exists('clients', 'id')->where('workspace_id', $workspaceId)],
            'status' => ['required', Rule::enum(ProjectStatus::class)],
            'due_date' => ['nullable', 'date'],
            'budget' => ['nullable', 'numeric', 'min:0', 'max:99999999'],
            'description' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Enter a project name.',
            'client_id.required' => 'Choose which client this project is for.',
            'client_id.exists' => 'Choose a client from this workspace.',
            'budget.numeric' => 'Enter the budget as a number, like 12000.',
            'budget.min' => 'The budget can’t be negative.',
        ];
    }

    /** @return array<string, mixed> */
    public function projectAttributes(): array
    {
        $data = $this->safe()->except('budget');
        $data['budget_cents'] = (int) round(((float) $this->input('budget', 0)) * 100);

        return $data;
    }
}
