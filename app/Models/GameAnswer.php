<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Selalu diakses lewat GameRound (yang sudah ber-scope workspace); jangan di-query langsung untuk klien. */
class GameAnswer extends Model
{
    protected $fillable = ['game_round_id', 'user_id', 'kind', 'answer', 'locked_at'];

    protected function casts(): array
    {
        return ['locked_at' => 'datetime'];
    }

    public function round(): BelongsTo
    {
        return $this->belongsTo(GameRound::class, 'game_round_id');
    }
}
