<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration 
{
    public function up(): void
    {
        Schema::table('petty_cash_requests', function (Blueprint $table) {
            $table->text('reimbursement_notes')->nullable()->after('payment_reference');
            $table->timestamp('reimbursed_at')->nullable()->after('reimbursement_notes');
        });
    }

    public function down(): void
    {
        Schema::table('petty_cash_requests', function (Blueprint $table) {
            $table->dropColumn(['reimbursement_notes', 'reimbursed_at']);
        });
    }
};
