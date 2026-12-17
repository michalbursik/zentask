<?php

namespace App\Http\Controllers;

use App\Actions\CreateTask;
use App\Http\Requests\TaskContentRequest;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Http\Response;

class TaskController extends Controller
{
    public function index(Request $request): JsonResource
    {
        return JsonResource::collection($request->user()->tasks()->orderBy('id')->get());
    }

    public function store(TaskContentRequest $request, CreateTask $createTask): JsonResource
    {
        $data = $request->validated();
        $task = $createTask($request->user(), $data['title'], $data['description'] ?? null);

        return JsonResource::make($task);
    }

    public function show(Task $task): JsonResource
    {
        return JsonResource::make($task);
    }

    public function update(TaskContentRequest $request, Task $task): JsonResource
    {
        $task->update($request->validated());

        return JsonResource::make($task);
    }

    public function destroy(Task $task): Response
    {
        $task->delete();

        return response()->noContent();
    }
}
