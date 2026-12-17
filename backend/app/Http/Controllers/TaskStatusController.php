<?php

namespace App\Http\Controllers;

use App\Http\Requests\TaskStatusRequest;
use App\Models\Task;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskStatusController extends Controller
{
    public function __invoke(TaskStatusRequest $request, Task $task): JsonResource
    {
        $task->update($request->validated());

        return JsonResource::make($task);
    }
}
