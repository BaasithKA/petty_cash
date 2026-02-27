<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PettyCashLedger extends Model
{
    protected $fillable = [
        'wallet_id',
        'direction',
        'amount',
        'balance_after',
        'reference_type',
        'reference_id',
        'created_by',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'balance_after' => 'integer',
        ];
    }

    public function wallet()
    {
        return $this->belongsTo(PettyCashWallet::class , 'wallet_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class , 'created_by');
    }
}
