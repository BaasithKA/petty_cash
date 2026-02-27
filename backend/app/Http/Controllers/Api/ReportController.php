<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PettyCashRequest;
use App\Models\PettyCashLedger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Barryvdh\DomPDF\Facade\Pdf;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\MonthlyReportExport;

class ReportController extends Controller
{
    public function monthly(Request $request)
    {
        $month = $request->get('month', now()->format('Y-m'));
        $startDate = $month . '-01';
        $endDate = date('Y-m-t', strtotime($startDate));

        $transactions = PettyCashRequest::with(['requester:id,name', 'division:id,name', 'category:id,name'])
            ->where('status', 'paid')
            ->whereBetween('paid_at', [$startDate, $endDate . ' 23:59:59'])
            ->orderBy('paid_at')
            ->get();

        $totalAmount = $transactions->sum('amount');

        // Monthly trend (last 6 months)
        $trend = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = now()->subMonths($i);
            $mStart = $m->startOfMonth()->toDateString();
            $mEnd = $m->endOfMonth()->toDateString();

            $trend[] = [
                'month' => $m->format('Y-m'),
                'label' => $m->format('M Y'),
                'total' => PettyCashRequest::where('status', 'paid')
                ->whereBetween('paid_at', [$mStart, $mEnd . ' 23:59:59'])
                ->sum('amount'),
            ];
        }

        return response()->json([
            'month' => $month,
            'transactions' => $transactions,
            'total_amount' => $totalAmount,
            'transaction_count' => $transactions->count(),
            'trend' => $trend,
        ]);
    }

    public function exportPdf(Request $request)
    {
        $month = $request->get('month', now()->format('Y-m'));
        $startDate = $month . '-01';
        $endDate = date('Y-m-t', strtotime($startDate));

        $transactions = PettyCashRequest::with(['requester:id,name', 'division:id,name', 'category:id,name'])
            ->where('status', 'paid')
            ->whereBetween('paid_at', [$startDate, $endDate . ' 23:59:59'])
            ->orderBy('paid_at')
            ->get();

        $pdf = Pdf::loadView('pdf.monthly_report', [
            'month' => $month,
            'transactions' => $transactions,
            'total_amount' => $transactions->sum('amount'),
        ]);

        return $pdf->download('laporan_bulanan_' . $month . '.pdf');
    }

    public function exportExcel(Request $request)
    {
        $month = $request->get('month', now()->format('Y-m'));

        return Excel::download(new MonthlyReportExport($month), 'laporan_bulanan_' . $month . '.xlsx');
    }
}
