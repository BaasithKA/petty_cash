<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PettyCashWallet extends Model
{
    protected $fillable = [
        'balance',
        'initial_amount',
        'threshold_warning_percent',
        'threshold_critical_percent',
    ];

    protected function casts(): array
    {
        return [
            'balance' => 'integer',
            'initial_amount' => 'integer',
            'threshold_warning_percent' => 'integer',
            'threshold_critical_percent' => 'integer',
        ];
    }

    /**
     * Get the health status based on current balance vs initial_amount thresholds
     */
    public function getHealthAttribute(): string
    {
        if ($this->initial_amount <= 0) {
            return 'healthy';
        }

        $percentage = ($this->balance / $this->initial_amount) * 100;

        if ($percentage <= $this->threshold_critical_percent) {
            return 'critical';
        }

        if ($percentage <= $this->threshold_warning_percent) {
            return 'warning';
        }

        return 'healthy';
    }

    /**
     * Get the balance percentage relative to initial_amount
     */
    public function getBalancePercentageAttribute(): float
    {
        if ($this->initial_amount <= 0) {
            return 100;
        }

        return round(($this->balance / $this->initial_amount) * 100, 2);
    }

    public function ledgers()
    {
        return $this->hasMany(PettyCashLedger::class , 'wallet_id');
    }
}
