<?php

use App\Actions\CreateTask;
use App\Models\User;
use Illuminate\Support\Facades\Concurrency;
use Illuminate\Support\Facades\DB;

it('serializes competing creations for one account on MySQL', function () {
    expect(DB::connection()->getDriverName())->toBe('mysql');
    $owner = User::factory()->create([
        'first_name' => 'Concurrent',
        'last_name' => 'Test',
        'email' => 'concurrent@example.test',
    ]);
    $id = $owner->id;
    $marker = sys_get_temp_dir().'/zentask-'.$id;

    try {
        // Keep the first insert uncommitted while a second process reads the old counter.
        runCompetingCreates($id, $marker);

        expect($owner->tasks()->orderBy('id')->pluck('key')->all())->toBe(
            array_map(fn ($n) => config('tasks.prefix').str_pad($n, config('tasks.digits'), '0', STR_PAD_LEFT), [1, 2])
        )->and($owner->fresh()->last_task_number)->toBe(2);
    } finally {
        @unlink($marker.'.locked');
        @unlink($marker.'.ready');
    }
});

function runCompetingCreates(int $id, string $marker): void
{
    Concurrency::driver('process')->run([
        static function () use ($id, $marker) {
            DB::transaction(function () use ($id, $marker) {
                app(CreateTask::class)(User::findOrFail($id), 'First');
                touch($marker.'.locked');
                // Release the row only once MySQL sees the second locking read.
                retry(200, function () use ($marker) {
                    $connection = (int) @file_get_contents($marker.'.ready');
                    if (! DB::selectOne("SELECT id FROM information_schema.processlist WHERE id = ? AND info LIKE '%for update%'", [$connection])) {
                        throw new RuntimeException('Second worker did not contend for the user row');
                    }
                }, 25);
            });
        },
        static function () use ($id, $marker) {
            retry(200, fn () => file_exists($marker.'.locked') ?: throw new RuntimeException('No locked row'), 25);
            $owner = User::findOrFail($id);
            file_put_contents($marker.'.ready', DB::selectOne('SELECT connection_id() AS id')->id);
            app(CreateTask::class)($owner, 'Second');
        },
    ], 15);
}
