<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration 
{
    public function up(): void
    {
        Schema::table('petty_cash_requests', function (Blueprint $table) {
            $table->string('type', 20)->default('request')->after('pc_no'); // 'request' or 'reimbursement'
        });
    }

    public function down(): void
    {
        Schema::table('petty_cash_requests', function (Blueprint $table) {
            $table->dropColumn('type');
        });
    }
};
