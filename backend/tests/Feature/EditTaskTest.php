<?php

use App\Models\User;

beforeEach(function () {
    $this->owner = User::create([
        'first_name' => 'Eva',
        'last_name' => 'Owner',
        'email' => 'owner@example.test',
        'password' => 'password',
    ]);
    $this->task = $this->owner->tasks()->create([
        'key' => 'ZEN00001',
        'title' => 'Original task',
        'description' => "First line\nSecond line",
        'done' => true,
    ]);
    $this->url = '/api/tasks/'.$this->task->id;
});

it('trims the edited content without changing other fields', function () {
    $other = User::create([
        'first_name' => 'Sam',
        'last_name' => 'Other',
        'email' => 'other@example.test',
        'password' => 'password',
    ]);
    $otherTask = $other->tasks()->create([
        'key' => 'ZEN00001',
        'title' => 'Other task',
        'description' => null,
        'done' => false,
    ]);
    $expected = [
        'id' => $this->task->id,
        'key' => 'ZEN00001',
        'title' => 'Updated task',
        'description' => "Updated\nDescription",
        'done' => true,
    ];

    $this->actingAs($this->owner)->patchJson($this->url, [
        'title' => '  Updated task ',
        'description' => " Updated\nDescription  ",
        'key' => 'ZEN99999',
        'done' => false,
        'user_id' => $other->id,
        'id' => $otherTask->id,
    ])->assertOk()->assertExactJson(['data' => $expected]);

    $this->assertDatabaseHas('tasks', $expected + ['user_id' => $this->owner->id]);
    $this->assertDatabaseHas('tasks', $otherTask->getAttributes());
    $this->getJson($this->url)->assertOk()->assertExactJson(['data' => $expected]);
});

it('clears the description when it is blank or null', function ($description) {
    $this->actingAs($this->owner)->patchJson($this->url, [
        'title' => $this->task->title,
        'description' => $description,
    ])->assertOk()->assertJsonPath('data.description', null);

    expect($this->task->fresh()->description)->toBeNull();
})->with([[''], [" \t\n "], [null]]);

it('rejects invalid content without changing the task', function ($data, $field) {
    $this->actingAs($this->owner)->patchJson($this->url, $data)
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    $this->assertDatabaseHas('tasks', $this->task->getAttributes());
})->with([
    [[], 'title'],
    [['title' => 'Valid title', 'description' => str_repeat('ř', 32768)], 'description'],
]);

it('changes only the title when the description is absent from the JSON body', function () {
    $this->actingAs($this->owner)->patchJson($this->url.'?description=Query', ['title' => 'New title'])
        ->assertOk()->assertJsonPath('data.title', 'New title')
        ->assertJsonPath('data.description', $this->task->description);

    $this->assertDatabaseHas('tasks', [
        'id' => $this->task->id,
        'title' => 'New title',
        'description' => $this->task->description,
    ]);
});
