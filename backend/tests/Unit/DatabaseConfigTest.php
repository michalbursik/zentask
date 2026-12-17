<?php

use Illuminate\Support\Env;

it('overrides the Compose database in Laravel’s environment', function () {
    expect(Env::get('DB_CONNECTION'))->toBe('sqlite')
        ->and(Env::get('DB_DATABASE'))->toBe(':memory:');
});
