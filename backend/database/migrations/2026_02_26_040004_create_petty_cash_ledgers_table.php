<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration 
{
    public function up(): void
    {
        Schema::create('petty_cash_ledgers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('wallet_id')->constrained('petty_cash_wallets');
            $table->string('direction', 5); // IN or OUT
            $table->bigInteger('amount');
            $table->bigInteger('balance_after');
            $table->string('reference_type', 20); // TOPUP or REQUEST_PAY
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['wallet_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('petty_cash_ledgers');
    }
};
