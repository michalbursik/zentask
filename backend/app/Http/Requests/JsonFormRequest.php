<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

abstract class JsonFormRequest extends FormRequest
{
    // FormRequest normally includes query parameters even when the body is JSON.
    public function validationData(): array
    {
        $mediaType = Str::before($this->header('Content-Type', ''), ';');

        return strtolower(trim($mediaType)) === 'application/json' ? $this->json()->all() : [];
    }
}
