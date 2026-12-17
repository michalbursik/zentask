<?php

namespace App\Http\Requests;

class RegisterRequest extends CredentialsRequest
{
    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'ascii', 'email', 'max:254'],
            'password' => ['bail', 'required', 'string', 'min:4', function ($attribute, $value, $fail) {
                if (! $this->validBcryptInput($value)) {
                    $fail('Use at most 72 bytes and no null characters.');
                }
            }],
        ];
    }
}
