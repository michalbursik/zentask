<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function session(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user()?->only(['id', 'first_name', 'last_name', 'email']),
        ])->header('Cache-Control', 'no-store');
    }

    public function register(Request $request): JsonResponse
    {
        $this->prepareCredentials($request);
        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'ascii', 'email', 'max:254'],
            'password' => ['bail', 'required', 'string', 'min:4', function ($attribute, $value, $fail) {
                if (! $this->validBcryptInput($value)) {
                    $fail('Use at most 72 bytes and no null characters.');
                }
            }],
        ]);

        // Always hash the submitted text, even when it resembles a bcrypt hash.
        $data['password'] = Hash::make($data['password']);
        try {
            $user = User::create($data);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => 'This email is already registered.']);
        }

        Auth::login($user);

        return $this->session($request)->setStatusCode(201);
    }

    public function login(Request $request): JsonResponse
    {
        $this->prepareCredentials($request);
        $credentials = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $key = 'login:'.hash('sha256', $request->ip().'|'.$credentials['email']);
        if (RateLimiter::tooManyAttempts($key, 5)) {
            return response()->json(['message' => 'Too many attempts.'], 429, [
                'Retry-After' => RateLimiter::availableIn($key),
            ]);
        }

        if (! Str::isAscii($credentials['email']) || ! $this->validBcryptInput($credentials['password'])
            || ! Auth::attempt($credentials)) {
            RateLimiter::hit($key);

            return response()->json(['message' => 'Invalid email or password.'], 422);
        }

        RateLimiter::clear($key);

        return $this->session($request);
    }

    public function logout(Request $request): Response
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }

    private function prepareCredentials(Request $request): void
    {
        abort_if(Auth::check(), 409, 'You are already signed in.');

        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower($request->input('email'))]);
        }
    }

    private function validBcryptInput(string $password): bool
    {
        return strlen($password) <= 72 && ! str_contains($password, "\0");
    }
}
