<?php

namespace Database\Seeders;

use App\Actions\CreateTask;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(CreateTask $createTask): void
    {
        DB::transaction(function () use ($createTask) {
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
                ["Review Michal's homework", "Build a full-stack task application. Apparently, you're looking at it right now.", true],
                ['Send Michal an offer', 'The candidate has demonstrated excellent taste in task applications. Time to discuss the next steps.', false],
                ['Sign the deal', 'Prepare the paperwork, shake hands and welcome Michal to the team.', false],
            ];

            foreach ($tasks as [$title, $description, $done]) {
                $createTask($user, $title, $description, $done);
            }
        });
    }
}
