<?php

use App\Models\User;

beforeEach(function () {
    $this->owner = User::create([
        'first_name' => 'Test',
        'last_name' => 'Owner',
        'email' => 'owner@example.test',
        'password' => '1234',
    ]);
    $this->task = $this->owner->tasks()->create([
        'key' => 'ZEN00001',
        'title' => 'Review task',
        'description' => 'Original description',
        'done' => false,
    ]);
    $this->url = '/api/tasks/'.$this->task->id.'/status';
});

it('completes and reopens a task idempotently without changing its contents', function () {
    $this->actingAs($this->owner);
    $expected = [
        'id' => $this->task->id,
        'key' => 'ZEN00001',
        'title' => 'Review task',
        'description' => 'Original description',
        'done' => true,
    ];

    $this->patchJson($this->url, [
        'done' => true,
        'title' => 'Changed title',
        'description' => 'Changed description',
        'key' => 'ZEN99999',
        'user_id' => 999,
    ])->assertOk()->assertExactJson(['data' => $expected]);
    $this->assertDatabaseHas('tasks', $expected + ['user_id' => $this->owner->id]);

    $completed = $this->task->fresh()->getAttributes();
    $this->travel(1)->minutes();
    $this->patchJson($this->url, ['done' => true])->assertOk()->assertExactJson(['data' => $expected]);
    expect($this->task->fresh()->getAttributes())->toBe($completed);

    $expected['done'] = false;
    $this->patchJson($this->url, ['done' => false])->assertOk()->assertExactJson(['data' => $expected]);
    $this->assertDatabaseHas('tasks', $expected + ['user_id' => $this->owner->id]);
});

it('rejects missing and non-boolean done values without changing the task', function (array $body) {
    $original = $this->task->fresh()->getAttributes();

    $this->actingAs($this->owner)->patchJson($this->url, $body)
        ->assertUnprocessable()->assertJsonValidationErrors(['done' => 'The done field must be a JSON boolean.']);
    expect($this->task->fresh()->getAttributes())->toBe($original);
})->with([
    'missing' => [[]],
    'null' => [['done' => null]],
    'zero' => [['done' => 0]],
    'one' => [['done' => 1]],
    'true string' => [['done' => 'true']],
    'false string' => [['done' => 'false']],
    'numeric string' => [['done' => '1']],
    'array' => [['done' => [true]]],
]);

it('requires a boolean in the JSON body', function () {
    $original = $this->task->fresh()->getAttributes();

    $this->actingAs($this->owner)->patchJson($this->url.'?done=1')
        ->assertUnprocessable()->assertJsonValidationErrors('done');
    $this->patch($this->url, ['done' => true])->assertUnprocessable()
        ->assertJsonValidationErrors('done');
    expect($this->task->fresh()->getAttributes())->toBe($original);
});
