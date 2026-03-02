<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\WalletController;
use App\Http\Controllers\Api\PettyCashRequestController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\DivisionController;
use App\Http\Controllers\Api\ExpenseCategoryController;

// ─── Auth ───────────────────────────────────────────────
Route::post('/login', [AuthController::class , 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class , 'logout']);
    Route::get('/me', [AuthController::class , 'me']);

    // ─── Master Data ────────────────────────────────────
    Route::get('/divisions', [DivisionController::class , 'index']);
    Route::get('/expense-categories', [ExpenseCategoryController::class , 'index']);

    // ─── Wallet (Saldo Kas Kecil) ───────────────────────
    Route::prefix('petty-cash')->group(function () {
            Route::get('/wallet', [WalletController::class , 'show']);
            Route::put('/wallet', [WalletController::class , 'update'])
                ->middleware('permission:wallet.update');
            Route::post('/wallet/topup', [WalletController::class , 'topup'])
                ->middleware('permission:wallet.topup');
            Route::get('/ledger', [WalletController::class , 'ledger'])
                ->middleware('permission:wallet.view');

            // ─── Requests ───────────────────────────────────
            Route::get('/requests', [PettyCashRequestController::class , 'index']);
            Route::post('/requests', [PettyCashRequestController::class , 'store'])
                ->middleware('permission:request.create_draft');
            Route::get('/requests/{pettyCashRequest}', [PettyCashRequestController::class , 'show']);
            Route::put('/requests/{pettyCashRequest}', [PettyCashRequestController::class , 'update']);
            Route::delete('/requests/{pettyCashRequest}', [PettyCashRequestController::class , 'destroy']);
            Route::post('/requests/{pettyCashRequest}/submit', [PettyCashRequestController::class , 'submit']);
            Route::post('/requests/{pettyCashRequest}/approve', [PettyCashRequestController::class , 'approve'])
                ->middleware('permission:request.approve');
            Route::post('/requests/{pettyCashRequest}/reject', [PettyCashRequestController::class , 'reject'])
                ->middleware('permission:request.reject');
            Route::post('/requests/{pettyCashRequest}/pay', [PettyCashRequestController::class , 'pay'])
                ->middleware('permission:request.pay');
            Route::get('/requests/{pettyCashRequest}/voucher', [PettyCashRequestController::class , 'voucher']);
            Route::post('/requests/{pettyCashRequest}/reimburse', [PettyCashRequestController::class , 'reimburse'])
                ->middleware('permission:request.reimburse');
        }
        );

        // ─── Dashboard & Reports ────────────────────────────
        Route::get('/dashboard/analytics', [DashboardController::class , 'analytics']);
        Route::get('/reports/monthly', [ReportController::class , 'monthly'])
            ->middleware('permission:report.view');
        Route::get('/reports/monthly/export/pdf', [ReportController::class , 'exportPdf'])
            ->middleware('permission:report.export');
        Route::get('/reports/monthly/export/excel', [ReportController::class , 'exportExcel'])
            ->middleware('permission:report.export');
    });
