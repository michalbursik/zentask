<?php

use App\Actions\CreateTask;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;

beforeEach(function () {
    config(['tasks.prefix' => 'ZEN', 'tasks.digits' => 5]);

    $this->owner = User::create([
        'first_name' => 'Eva',
        'last_name' => 'Test',
        'email' => 'eva@example.test',
        'password' => 'password',
    ]);
    $this->other = User::create([
        'first_name' => 'Anna',
        'last_name' => 'Test',
        'email' => 'anna@example.test',
        'password' => 'password',
    ]);
});

it('trims task fields on creation and preserves internal whitespace on reload', function () {
    $response = $this->actingAs($this->owner)->postJson('/api/tasks', [
        'title' => '  Plan a meeting  ',
        'description' => "  First  line\nSecond line\u{200B}  ",
    ])->assertCreated();

    $payload = [
        'id' => $this->owner->tasks()->sole()->id,
        'key' => 'ZEN00001',
        'title' => 'Plan a meeting',
        'description' => "First  line\nSecond line",
        'done' => false,
    ];
    $response->assertExactJson(['data' => $payload]);
    $this->getJson('/api/tasks')->assertExactJson(['data' => [$payload]]);
    $this->assertDatabaseHas('tasks', ['user_id' => $this->owner->id] + $payload);
});

it('starts an independent key sequence after switching accounts', function () {
    config(['tasks.prefix' => 'TASK', 'tasks.digits' => 3]);

    $this->actingAs($this->owner)->postJson('/api/tasks', ['title' => 'First'])
        ->assertCreated()->assertJsonPath('data.key', 'TASK001')->assertJsonPath('data.description', null);
    $this->postJson('/api/tasks', ['title' => 'Second', 'description' => ''])
        ->assertCreated()->assertJsonPath('data.key', 'TASK002')->assertJsonPath('data.description', null);
    $this->postJson('/api/logout')->assertNoContent();
    $this->postJson('/api/login', ['email' => $this->other->email, 'password' => 'password'])->assertOk();
    $this->getJson('/api/tasks')->assertExactJson(['data' => []]);
    $this->postJson('/api/tasks', ['title' => 'Other owner', 'description' => null])
        ->assertCreated()->assertJsonPath('data.key', 'TASK001')->assertJsonPath('data.description', null);

    expect($this->owner->fresh()->last_task_number)->toEqual(2)
        ->and($this->other->fresh()->last_task_number)->toEqual(1);
});

it('ignores client-supplied identity, key, counter and completion fields', function () {
    $foreign = $this->other->tasks()->create(['key' => 'ZEN00001', 'title' => 'Other task']);

    $response = $this->actingAs($this->owner)->postJson('/api/tasks', [
        'id' => $foreign->id,
        'user_id' => $this->other->id,
        'key' => 'SPOOF',
        'last_task_number' => 99,
        'done' => true,
        'title' => 'My task',
    ])->assertCreated()->assertJsonPath('data.key', 'ZEN00001')->assertJsonPath('data.done', false);

    expect($response->json('data.id'))->not->toBe($foreign->id);
    $this->assertDatabaseHas('tasks', ['id' => $response->json('data.id'), 'user_id' => $this->owner->id]);
    $this->assertDatabaseHas('tasks', ['id' => $foreign->id, 'user_id' => $this->other->id, 'title' => 'Other task', 'done' => false]);
    expect($this->owner->fresh()->last_task_number)->toEqual(1)
        ->and($this->other->fresh()->last_task_number)->toEqual(0);
    $this->assertDatabaseCount('tasks', 2);
});

it('rejects invalid content without consuming a key', function (array $data, string $field) {
    $this->actingAs($this->owner)->postJson('/api/tasks', $data)
        ->assertUnprocessable()->assertJsonValidationErrors($field);

    $this->assertDatabaseCount('tasks', 0);
    expect($this->owner->fresh()->last_task_number)->toEqual(0);
})->with([
    [[], 'title'],
    [['title' => null], 'title'],
    [['title' => '   '], 'title'],
    [['title' => "\u{200B}"], 'title'],
    [['title' => 123], 'title'],
    [['title' => str_repeat('a', 256)], 'title'],
    [['title' => 'Valid', 'description' => ['invalid']], 'description'],
    [['title' => 'Valid', 'description' => str_repeat('ř', 32768)], 'description'],
]);

it('accepts the maximum title length and description byte length', function () {
    $title = str_repeat('ř', 255);
    $description = str_repeat('ř', 32767).'a';

    $this->actingAs($this->owner)->postJson('/api/tasks', compact('title', 'description'))
        ->assertCreated()->assertJsonPath('data.title', $title)->assertJsonPath('data.description', $description);
});

it('rolls back the counter when the insertion fails', function () {
    $conflict = $this->owner->tasks()->create(['key' => 'ZEN00001', 'title' => 'Conflict']);
    $createTask = app(CreateTask::class);

    expect(fn () => $createTask($this->owner, 'Cannot be inserted'))->toThrow(UniqueConstraintViolationException::class)
        ->and($this->owner->fresh()->last_task_number)->toEqual(0);
    $this->assertDatabaseCount('tasks', 1);

    $conflict->delete();
    expect($createTask($this->owner, 'Retry')->key)->toBe('ZEN00001');
});

it('seeds the demo with allocated keys and preserves its counter when seeding again', function () {
    config(['tasks.prefix' => 'DEMO', 'tasks.digits' => 2]);
    $this->seed();
    $demo = User::where('email', 'martin@srpon.test')->firstOrFail();

    $this->actingAs($demo)->getJson('/api/tasks')->assertOk()
        ->assertJsonPath('data.*.key', ['DEMO01', 'DEMO02', 'DEMO03', 'DEMO04'])
        ->assertJsonPath('data.0.done', true)
        ->assertJsonPath('data.3.done', false);

    $demo->tasks()->delete();
    $this->seed();
    expect($demo->tasks()->count())->toBe(0);
    expect(User::where('email', $demo->email)->sole()->id)->toBe($demo->id);

    $this->actingAs($demo)->postJson('/api/tasks', ['title' => 'After deletion'])
        ->assertCreated()->assertJsonPath('data.key', 'DEMO05');
});

it('only creates tasks from JSON body fields', function () {
    $this->actingAs($this->owner);
    $this->postJson('/api/tasks?title=Query')->assertUnprocessable()->assertJsonValidationErrors('title');
    $this->post('/api/tasks', ['title' => 'Form'])->assertUnprocessable()->assertJsonValidationErrors('title');
    $this->postJson('/api/tasks', ['title' => 'Unsupported'], ['Content-Type' => 'application/problem+json'])
        ->assertUnprocessable()->assertJsonValidationErrors('title');
    $this->postJson('/api/tasks?description=Query', ['title' => 'Body'], ['Content-Type' => 'application/json; charset=utf-8'])
        ->assertCreated()->assertJsonPath('data.description', null)->assertJsonPath('data.key', 'ZEN00001');
});
