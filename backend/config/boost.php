<?php

declare(strict_types=1);

use Laravel\Boost\Mcp\Tools\BrowserLogs;
use Laravel\Boost\Mcp\Tools\DatabaseConnections;
use Laravel\Boost\Mcp\Tools\DatabaseQuery;
use Laravel\Boost\Mcp\Tools\GetAbsoluteUrl;
use Laravel\Boost\Mcp\Tools\LastError;
use Laravel\Boost\Mcp\Tools\ReadLogEntries;
use Laravel\Boost\Mcp\Tools\RecordRule;
use Laravel\Boost\Mcp\Tools\Tinker;

return [
    'browser_logs_watcher' => false,

    'rules' => [
        'enabled' => false,
        'scoped_guidelines' => false,
    ],

    'mcp' => [
        'tools' => [
            'exclude' => [
                BrowserLogs::class,
                DatabaseConnections::class,
                DatabaseQuery::class,
                GetAbsoluteUrl::class,
                LastError::class,
                ReadLogEntries::class,
                RecordRule::class,
                Tinker::class,
            ],
        ],
    ],
];
