<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class InvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // checked by the policy in the controller
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', Rule::exists('projects', 'id')->where('workspace_id', $this->user()->current_workspace_id)],
            'issue_date' => ['required', 'date'],
            'due_date' => ['required', 'date', 'after_or_equal:issue_date'],
            'tax_rate_bp' => ['required', 'integer', Rule::in([0, 800])],
            'notes' => ['nullable', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.description' => ['required', 'string', 'max:200'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:9999', 'decimal:0,2'],
            'items.*.unit_cents' => ['required', 'integer', 'min:0', 'max:10000000000'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'project_id.required' => 'Choose which project this invoice is for.',
            'due_date.after_or_equal' => 'The due date can’t be before the issue date.',
            'items.required' => 'Add at least one line.',
            'items.min' => 'Add at least one line.',
            'items.*.description.required' => 'Describe what this line is for.',
            'items.*.quantity.gt' => 'Quantity must be more than 0.',
            'items.*.quantity.decimal' => 'Use up to 2 decimal places.',
        ];
    }

    /** @return array<string, mixed> */
    public function invoiceData(): array
    {
        return [
            ...$this->safe()->only(['project_id', 'issue_date', 'due_date', 'tax_rate_bp', 'notes']),
            'items' => array_map(fn (array $i) => [
                'description' => $i['description'],
                'quantity' => (string) $i['quantity'],
                'unit_cents' => (int) $i['unit_cents'],
            ], $this->validated('items')),
        ];
    }
}
