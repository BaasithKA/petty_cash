<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PettyCashRequest;
use App\Models\PettyCashWallet;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function analytics(Request $request)
    {
        $from = $request->get('from', now()->startOfMonth()->toDateString());
        $to = $request->get('to', now()->endOfMonth()->toDateString());

        $wallet = PettyCashWallet::find(1);

        // Summary counts
        $submittedCount = PettyCashRequest::where('status', 'submitted')->count();
        $approvedCount = PettyCashRequest::where('status', 'approved')->count();
        $paidCount = PettyCashRequest::where('status', 'paid')
            ->whereBetween('paid_at', [$from, $to . ' 23:59:59'])
            ->count();

        // Total spent (paid) in period
        $totalSpent = PettyCashRequest::where('status', 'paid')
            ->whereBetween('paid_at', [$from, $to . ' 23:59:59'])
            ->sum('amount');

        // By Division (bar chart)
        $byDivision = PettyCashRequest::where('status', 'paid')
            ->whereBetween('paid_at', [$from, $to . ' 23:59:59'])
            ->join('divisions', 'petty_cash_requests.division_id', '=', 'divisions.id')
            ->select('divisions.name as division', DB::raw('SUM(petty_cash_requests.amount) as total'))
            ->groupBy('divisions.name')
            ->orderByDesc('total')
            ->get();

        // By Category (donut chart)
        $byCategory = PettyCashRequest::where('status', 'paid')
            ->whereBetween('paid_at', [$from, $to . ' 23:59:59'])
            ->join('expense_categories', 'petty_cash_requests.category_id', '=', 'expense_categories.id')
            ->select('expense_categories.name as category', DB::raw('SUM(petty_cash_requests.amount) as total'))
            ->groupBy('expense_categories.name')
            ->orderByDesc('total')
            ->get();

        return response()->json([
            'wallet' => $wallet ? [
                'balance' => $wallet->balance,
                'initial_amount' => $wallet->initial_amount,
                'health' => $wallet->health,
                'balance_percentage' => $wallet->balance_percentage,
            ] : null,
            'summary' => [
                'submitted_count' => $submittedCount,
                'approved_count' => $approvedCount,
                'paid_count' => $paidCount,
                'total_spent' => $totalSpent,
            ],
            'by_division' => $byDivision,
            'by_category' => $byCategory,
            'period' => [
                'from' => $from,
                'to' => $to,
            ],
        ]);
    }
}
