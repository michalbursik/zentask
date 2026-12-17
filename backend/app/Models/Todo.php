<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['key', 'title', 'description', 'done'])]
class Todo extends Model
{
    protected function casts(): array
    {
        return ['done' => 'boolean'];
    }
}
