<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->rename('todos', 'tasks', 'last_todo_number', 'last_task_number');
    }

    public function down(): void
    {
        $this->rename('tasks', 'todos', 'last_task_number', 'last_todo_number');
    }

    private function rename(string $from, string $to, string $oldCounter, string $newCounter): void
    {
        Schema::rename($from, $to);
        Schema::table($to, function (Blueprint $table) use ($from, $to) {
            $table->renameIndex($from.'_user_id_key_unique', $to.'_user_id_key_unique');
            $table->dropForeign($from.'_user_id_foreign');
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });
        Schema::table('users', function (Blueprint $table) use ($oldCounter, $newCounter) {
            $table->renameColumn($oldCounter, $newCounter);
        });
    }
};
