<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;

it('backfills each existing counter from the highest legacy key', function () {
    $owner = User::factory()->create(['email' => 'owner@example.test']);
    $other = User::factory()->create(['email' => 'other@example.test']);
    $rename = require database_path('migrations/2026_12_18_000001_rename_todos_to_tasks.php');
    $rename->down();
    $migration = require database_path('migrations/2026_12_17_000003_add_last_todo_number_to_users.php');
    $migration->down();
    config(['tasks.prefix' => 'X9', 'tasks.digits' => 3]);

    $demo = User::create([
        'first_name' => 'Martin',
        'last_name' => 'Srpoň',
        'email' => 'martin@srpon.test',
        'password' => 'keyboard',
    ]);
    DB::table('todos')->insert(['user_id' => $demo->id, 'key' => 'ZEN00001', 'title' => 'Legacy demo task']);
    DB::table('todos')->insert(['user_id' => $demo->id, 'key' => 'ZEN00004', 'title' => 'Last demo task']);
    DB::table('todos')->insert(['user_id' => $owner->id, 'key' => 'X9007', 'title' => 'Existing task']);
    DB::table('todos')->insert(['user_id' => $owner->id, 'key' => 'X9002', 'title' => 'Earlier number']);
    DB::table('todos')->insert(['user_id' => $other->id, 'key' => 'OLD0010', 'title' => 'Previous prefix']);

    $migration->up();
    $rename->up();

    $this->seed();
    expect($demo->tasks()->count())->toBe(2);
    $this->actingAs($demo)->postJson('/api/tasks', ['title' => 'Next demo task'])
        ->assertCreated()->assertJsonPath('data.key', 'X9005');
    $this->actingAs($owner)->postJson('/api/tasks', ['title' => 'Next'])
        ->assertCreated()->assertJsonPath('data.key', 'X9008');
    $this->actingAs($other)->postJson('/api/tasks', ['title' => 'Next for other'])
        ->assertCreated()->assertJsonPath('data.key', 'X9011');
    $this->assertDatabaseHas('tasks', ['key' => 'X9007', 'title' => 'Existing task']);
    $this->assertDatabaseHas('tasks', ['key' => 'OLD0010', 'title' => 'Previous prefix']);
});

it('preserves task ids and the counter above the last remaining key on upgrade', function () {
    config(['tasks.prefix' => 'ZEN', 'tasks.digits' => 5]);
    $owner = User::factory()->create(['email' => 'upgrade@example.test']);
    $rename = require database_path('migrations/2026_12_18_000001_rename_todos_to_tasks.php');
    $rename->down();
    DB::table('users')->where('id', $owner->id)->update(['last_todo_number' => 8]);
    $id = DB::table('todos')->insertGetId([
        'user_id' => $owner->id,
        'key' => 'ZEN00004',
        'title' => 'Remaining task',
        'done' => true,
    ]);
    $rename->up();

    $this->assertDatabaseHas('tasks', ['id' => $id, 'user_id' => $owner->id, 'key' => 'ZEN00004', 'done' => true]);
    expect($owner->fresh()->last_task_number)->toEqual(8);
    $this->actingAs($owner)->postJson('/api/tasks', ['title' => 'Next'])->assertCreated();
    $this->assertDatabaseHas('tasks', ['user_id' => $owner->id, 'key' => 'ZEN00009']);
});
