<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PettyCashWallet;
use App\Models\PettyCashLedger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Models\Activity;

class WalletController extends Controller
{
    public function show()
    {
        $wallet = PettyCashWallet::findOrFail(1);

        return response()->json([
            'id' => $wallet->id,
            'balance' => $wallet->balance,
            'initial_amount' => $wallet->initial_amount,
            'threshold_warning_percent' => $wallet->threshold_warning_percent,
            'threshold_critical_percent' => $wallet->threshold_critical_percent,
            'health' => $wallet->health,
            'balance_percentage' => $wallet->balance_percentage,
        ]);
    }

    public function update(Request $request)
    {
        $request->validate([
            'initial_amount' => 'required|integer|min:0',
            'threshold_warning_percent' => 'required|integer|min:1|max:100',
            'threshold_critical_percent' => 'required|integer|min:1|max:100',
        ]);

        $wallet = PettyCashWallet::findOrFail(1);
        $wallet->update($request->only([
            'initial_amount',
            'threshold_warning_percent',
            'threshold_critical_percent',
        ]));

        activity('wallet')
            ->performedOn($wallet)
            ->causedBy(auth()->user())
            ->withProperties(['action' => 'wallet_settings_updated'])
            ->log('Wallet settings updated');

        return response()->json([
            'message' => 'Pengaturan wallet berhasil diperbarui.',
            'wallet' => $wallet->fresh(),
        ]);
    }

    public function topup(Request $request)
    {
        $request->validate([
            'amount' => 'required|integer|min:1',
            'notes' => 'nullable|string|max:500',
            'reference' => 'nullable|string|max:100',
        ]);

        $result = DB::transaction(function () use ($request) {
            $wallet = PettyCashWallet::lockForUpdate()->findOrFail(1);

            $wallet->balance += $request->amount;
            $wallet->save();

            $ledger = PettyCashLedger::create([
                'wallet_id' => $wallet->id,
                'direction' => 'IN',
                'amount' => $request->amount,
                'balance_after' => $wallet->balance,
                'reference_type' => 'TOPUP',
                'reference_id' => null,
                'created_by' => auth()->id(),
                'notes' => $request->notes,
            ]);

            activity('wallet')
                ->performedOn($wallet)
                ->causedBy(auth()->user())
                ->withProperties([
                'action' => 'wallet_topped_up',
                'amount' => $request->amount,
                'balance_after' => $wallet->balance,
            ])
                ->log('Wallet topped up');

            return ['wallet' => $wallet, 'ledger' => $ledger];
        });

        return response()->json([
            'message' => 'Top up berhasil.',
            'wallet' => $result['wallet'],
            'ledger' => $result['ledger'],
        ]);
    }

    public function ledger(Request $request)
    {
        $query = PettyCashLedger::with('creator:id,name')
            ->where('wallet_id', 1)
            ->orderByDesc('created_at');

        if ($request->has('direction')) {
            $query->where('direction', $request->direction);
        }

        if ($request->has('from')) {
            $query->where('created_at', '>=', $request->from);
        }

        if ($request->has('to')) {
            $query->where('created_at', '<=', $request->to . ' 23:59:59');
        }

        $ledgers = $query->paginate($request->get('per_page', 20));

        return response()->json($ledgers);
    }
}
