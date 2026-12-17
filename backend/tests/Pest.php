<?php

use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

pest()->extend(TestCase::class)->use(RefreshDatabase::class)->in('Feature');

// Schema changes and independent worker processes require committed rows.
pest()->extend(TestCase::class)->use(DatabaseMigrations::class)->in('Integration');
