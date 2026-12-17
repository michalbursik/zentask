<?php

namespace Tests;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use RuntimeException;

trait RefreshInMemoryDatabase
{
    use RefreshDatabase;

    // RefreshDatabase runs migrate:fresh before Pest's beforeEach hooks.
    protected function beforeRefreshingDatabase(): void
    {
        $connection = DB::connection();
        if ($connection->getDriverName() !== 'sqlite' || $connection->getDatabaseName() !== ':memory:') {
            throw new RuntimeException('Refusing to refresh a persistent database.');
        }
    }
}
