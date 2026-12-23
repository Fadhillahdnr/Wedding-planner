<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GameQuestion extends Model
{
    protected $fillable = ['type', 'text', 'options', 'category', 'level'];

    protected function casts(): array
    {
        return ['options' => 'array'];
    }
}
