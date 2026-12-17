<?php

namespace App\Http\Requests;

use Illuminate\Support\Str;

abstract class CredentialsRequest extends JsonFormRequest
{
    protected function prepareForValidation(): void
    {
        abort_if($this->user(), 409, 'You are already signed in.');

        if (is_string($email = $this->json('email'))) {
            $this->json()->set('email', Str::lower($email));
        }
    }

    protected function validBcryptInput(string $password): bool
    {
        return strlen($password) <= 72 && ! str_contains($password, "\0");
    }
}
