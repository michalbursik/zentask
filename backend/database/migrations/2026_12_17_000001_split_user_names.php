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
            $table->renameColumn('name', 'first_name');
            $table->string('last_name', 100)->default('');
        });
    }

    public function down(): void
    {
        DB::table('users')->eachById(function ($user) {
            DB::table('users')->where('id', $user->id)->update([
                'first_name' => trim($user->first_name.' '.$user->last_name),
            ]);
        });
        Schema::table('users', function (Blueprint $table) {
            $table->renameColumn('first_name', 'name');
            $table->dropColumn('last_name');
        });
    }
};
