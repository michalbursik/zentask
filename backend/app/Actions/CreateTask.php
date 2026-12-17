<?php

namespace App\Actions;

use App\Models\Task;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CreateTask
{
    public function __invoke(User $user, string $title, ?string $description = null, bool $done = false): Task
    {
        return DB::transaction(function () use ($user, $title, $description, $done) {
            $owner = User::query()->lockForUpdate()->findOrFail($user->getKey());
            $number = $owner->last_task_number + 1;
            $owner->last_task_number = $number;
            $owner->save();

            return $owner->tasks()->create([
                'key' => config('tasks.prefix').str_pad($number, config('tasks.digits'), '0', STR_PAD_LEFT),
                'title' => $title,
                'description' => $description,
                'done' => $done,
            ]);
        });
    }
}
