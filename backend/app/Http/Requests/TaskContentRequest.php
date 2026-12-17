<?php

namespace App\Http\Requests;

class TaskContentRequest extends JsonFormRequest
{
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['bail', 'nullable', 'string', static function ($attribute, $value, $fail) {
                if (strlen($value) > 65535) {
                    $fail('Use at most 65535 UTF-8 bytes.');
                }
            }],
        ];
    }
}
