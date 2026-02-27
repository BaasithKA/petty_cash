<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration 
{
    public function up(): void
    {
        Schema::create('petty_cash_wallets', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('balance')->default(0); // in rupiah
            $table->bigInteger('initial_amount')->default(0); // basis for threshold %
            $table->integer('threshold_warning_percent')->default(30);
            $table->integer('threshold_critical_percent')->default(20);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('petty_cash_wallets');
    }
};
