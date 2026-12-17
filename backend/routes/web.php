<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\TaskStatusController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    Route::get('session', [AuthController::class, 'session']);
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:registration');
    Route::post('login', [AuthController::class, 'login']);

    Route::middleware('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::prefix('tasks')->middleware('cache.headers:no_store')->group(function () {
            Route::get('/', [TaskController::class, 'index']);
            Route::post('/', [TaskController::class, 'store']);
            Route::get('{task}', [TaskController::class, 'show'])->whereNumber('task');
            Route::patch('{task}', [TaskController::class, 'update'])->whereNumber('task');
            Route::patch('{task}/status', TaskStatusController::class)->whereNumber('task');
            Route::delete('{task}', [TaskController::class, 'destroy'])->whereNumber('task');
        });
    });
});
