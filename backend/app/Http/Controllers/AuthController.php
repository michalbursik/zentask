<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function session(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user()?->only(['id', 'first_name', 'last_name', 'email']),
        ])->header('Cache-Control', 'no-store');
    }

    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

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

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $key = 'login:'.hash('sha256', $request->ip().'|'.$credentials['email']);
        if (RateLimiter::tooManyAttempts($key, 5)) {
            return response()->json(['message' => 'Too many attempts.'], 429, [
                'Retry-After' => RateLimiter::availableIn($key),
            ]);
        }

        if (! $request->canAttemptLogin() || ! Auth::attempt($credentials)) {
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
}
