<?php

namespace App\Models;

use App\Models\Concerns\BelongsToWedding;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GameSession extends Model
{
    use BelongsToWedding;

    protected $fillable = ['type', 'level', 'status', 'approved_by', 'finished_at'];

    protected function casts(): array
    {
        return ['finished_at' => 'datetime'];
    }

    public function rounds(): HasMany
    {
        return $this->hasMany(GameRound::class)->orderBy('position');
    }
}
