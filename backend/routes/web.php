<?php

use App\Http\Controllers\AuthController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    Route::get('session', [AuthController::class, 'session']);
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:registration');
    Route::post('login', [AuthController::class, 'login']);

    Route::middleware('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('todos', function (Request $request) {
            return response()->json([
                'todos' => $request->user()->todos()->orderBy('id')->get(['key', 'title', 'description', 'done']),
            ])->header('Cache-Control', 'no-store');
        });
    });
});
