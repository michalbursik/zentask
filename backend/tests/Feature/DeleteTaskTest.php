<?php

use App\Models\User;

beforeEach(function () {
    config(['tasks.prefix' => 'ABC', 'tasks.digits' => 3]);
    $this->owner = User::factory()->create([
        'first_name' => 'Eva',
        'last_name' => 'Novak',
        'email' => 'eva@example.test',
    ]);
});

it('deletes an owned task and removes it from subsequent list and detail requests', function () {
    $task = $this->owner->tasks()->create(['key' => 'ABC001', 'title' => 'Delete me', 'done' => true]);
    $remaining = $this->owner->tasks()->create(['key' => 'ABC002', 'title' => 'Keep me', 'done' => false]);

    $this->actingAs($this->owner);
    $this->getJson('/api/tasks/'.$task->id)->assertOk();
    $this->getJson('/api/tasks')->assertJsonCount(2, 'data');

    $this->deleteJson('/api/tasks/'.$task->id)->assertNoContent();

    $this->assertDatabaseMissing('tasks', ['id' => $task->id]);
    $this->getJson('/api/tasks')->assertExactJson([
        'data' => [$remaining->fresh()->only(['id', 'key', 'title', 'description', 'done'])],
    ]);
    $this->getJson('/api/tasks/'.$task->id)->assertNotFound();
    $this->deleteJson('/api/tasks/'.$task->id)->assertNotFound();
});

it('never reuses keys after deleting the highest key or all remaining tasks', function () {
    $this->actingAs($this->owner);

    $first = $this->postJson('/api/tasks', ['title' => 'First'])
        ->assertCreated()->assertJsonPath('data.key', 'ABC001')->json('data.id');
    $second = $this->postJson('/api/tasks', ['title' => 'Second'])
        ->assertCreated()->assertJsonPath('data.key', 'ABC002')->json('data.id');

    $this->deleteJson('/api/tasks/'.$second)->assertNoContent();
    $third = $this->postJson('/api/tasks', ['title' => 'Third'])
        ->assertCreated()->assertJsonPath('data.key', 'ABC003')->json('data.id');

    $this->deleteJson('/api/tasks/'.$first)->assertNoContent();
    $this->deleteJson('/api/tasks/'.$third)->assertNoContent();
    $this->getJson('/api/tasks')->assertExactJson(['data' => []]);

    $this->postJson('/api/tasks', ['title' => 'Fourth'])
        ->assertCreated()->assertJsonPath('data.key', 'ABC004');
});
