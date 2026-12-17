<?php

use App\Models\User;

beforeEach(function () {
    $this->owner = User::factory()->create([
        'first_name' => 'Eva',
        'last_name' => 'Owner',
        'email' => 'owner@example.test',
    ]);
    $this->other = User::factory()->create([
        'first_name' => 'Sam',
        'last_name' => 'Other',
        'email' => 'sam@example.test',
    ]);
    $this->task = $this->owner->tasks()->create([
        'key' => 'ZEN00001',
        'title' => 'Original task',
        'description' => "First line\nSecond line",
        'done' => true,
    ]);
    $this->url = '/api/tasks/'.$this->task->id;
});

it('requires login for every task endpoint before validation', function () {
    $this->getJson('/api/tasks')->assertUnauthorized();
    $this->postJson('/api/tasks', ['title' => 'Guest task'])->assertUnauthorized();
    $this->postJson('/api/tasks')->assertUnauthorized();
    $this->getJson($this->url)->assertUnauthorized();
    $this->patchJson($this->url, ['title' => 'Guest edit'])->assertUnauthorized();
    $this->patchJson($this->url)->assertUnauthorized();
    $this->patchJson($this->url.'/status', ['done' => false])->assertUnauthorized();
    $this->patchJson($this->url.'/status')->assertUnauthorized();
    $this->deleteJson($this->url)->assertUnauthorized();

    $this->assertDatabaseCount('tasks', 1);
    $this->assertDatabaseHas('tasks', $this->task->getAttributes());
    expect($this->owner->fresh()->last_task_number)->toEqual(0);
});

it('isolates reads and writes between accounts even when task keys match', function () {
    $own = $this->other->tasks()->create(['key' => $this->task->key, 'title' => 'My task', 'done' => false]);
    $expected = ['id' => $own->id, 'key' => 'ZEN00001', 'title' => 'My task', 'description' => null, 'done' => false];

    $this->actingAs($this->other)->getJson('/api/tasks?user_id='.$this->owner->id)
        ->assertOk()->assertExactJson(['data' => [$expected]]);
    $this->getJson('/api/tasks/'.$own->id)->assertOk()->assertExactJson(['data' => $expected]);
    $this->getJson($this->url)->assertNotFound();
    $this->patchJson($this->url, ['title' => 'Foreign edit'])->assertNotFound();
    $this->patchJson($this->url.'/status', ['done' => false])->assertNotFound();
    $this->deleteJson($this->url)->assertNotFound();

    $this->assertDatabaseHas('tasks', $this->task->getAttributes());
    $this->assertDatabaseHas('tasks', $own->getAttributes());
});

it('returns the same 404 for foreign and missing tasks before validating input', function () {
    $this->actingAs($this->other);
    $expected = ['message' => 'Task not found.'];
    foreach ([$this->task->id, $this->task->id + 1, '9999999999999999999999'] as $id) {
        $url = '/api/tasks/'.$id;
        $this->getJson($url)->assertNotFound()->assertExactJson($expected);
        $this->patchJson($url)->assertNotFound()->assertExactJson($expected);
        $this->patchJson($url.'/status')->assertNotFound()->assertExactJson($expected);
        $this->deleteJson($url)->assertNotFound()->assertExactJson($expected);
    }

    $this->assertDatabaseCount('tasks', 1);
    $this->assertDatabaseHas('tasks', $this->task->getAttributes());
});
