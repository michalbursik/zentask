<?php

return [
    'prefix' => env('TASK_KEY_PREFIX', env('TODO_KEY_PREFIX', 'ZEN')),
    'digits' => (int) env('TASK_KEY_DIGITS', env('TODO_KEY_DIGITS', 5)),
];
