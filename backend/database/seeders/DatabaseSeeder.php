<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $user = User::firstOrCreate(['email' => 'martin@srpon.test'], [
                'first_name' => 'Martin',
                'last_name' => 'Srpoň',
                'password' => 'keyboard',
            ]);

            if (! $user->wasRecentlyCreated) {
                return;
            }

            $tasks = [
                ['Initial screening call', 'Get to know Michal, discuss expectations and introduce the opportunity.', true],
                ["Review Michal's homework", "Build a full-stack todo application. Apparently, you're looking at it right now.", true],
                ['Send Michal an offer', 'The candidate has demonstrated excellent taste in todo applications. Time to discuss the next steps.', false],
                ['Sign the deal', 'Prepare the paperwork, shake hands and welcome Michal to the team.', false],
            ];

            foreach ($tasks as $index => [$title, $description, $done]) {
                $user->todos()->create([
                    'key' => config('todos.prefix').str_pad($index + 1, config('todos.digits'), '0', STR_PAD_LEFT),
                    'title' => $title,
                    'description' => $description,
                    'done' => $done,
                ]);
            }
        });
    }
}
