<?php

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

uses(TestCase::class);

it('connects to the dedicated MySQL test database as the test user', function () {
    $connection = DB::selectOne('SELECT DATABASE() AS db, CURRENT_USER() AS account');

    expect(DB::connection()->getDriverName())->toBe('mysql')
        ->and($connection->db)->toBe('zentask_test')
        ->and($connection->account)->toBe('zentask_test@%');
});
