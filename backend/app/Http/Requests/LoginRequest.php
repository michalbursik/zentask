<?php

namespace App\Http\Requests;

use Illuminate\Support\Str;

class LoginRequest extends CredentialsRequest
{
    public function rules(): array
    {
        return [
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ];
    }

    // Treat unsupported inputs like incorrect credentials, including for rate limiting.
    public function canAttemptLogin(): bool
    {
        return Str::isAscii($this->validated('email'))
            && $this->validBcryptInput($this->validated('password'));
    }
}
