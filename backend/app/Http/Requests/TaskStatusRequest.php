<?php

namespace App\Http\Requests;

class TaskStatusRequest extends JsonFormRequest
{
    public function rules(): array
    {
        return ['done' => ['required', 'boolean:strict']];
    }

    public function messages(): array
    {
        return ['done.*' => 'The done field must be a JSON boolean.'];
    }
}
