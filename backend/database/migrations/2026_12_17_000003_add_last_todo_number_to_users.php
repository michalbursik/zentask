<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->unsignedBigInteger('last_todo_number')->default(0);
        });

        $prefix = config('tasks.prefix');

        DB::table('todos')->chunkById(1000, function ($todos) use ($prefix) {
            foreach ($todos as $todo) {
                $suffix = str_starts_with($todo->key, $prefix) ? substr($todo->key, strlen($prefix)) : '';

                // Preserve keys from installations whose configured prefix has changed.
                if (! ctype_digit($suffix)) {
                    preg_match('/[0-9]+$/D', $todo->key, $matches);
                    $suffix = $matches[0] ?? '0';
                }

                $number = (int) $suffix;
                DB::table('users')->where('id', $todo->user_id)
                    ->where('last_todo_number', '<', $number)
                    ->update(['last_todo_number' => $number]);
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('last_todo_number');
        });
    }
};
