'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { formatRupiah, formatDateTime, getHealthColor, getHealthBg } from '@/lib/utils';
import { Wallet, ArrowUpCircle, ArrowDownCircle, TrendingUp } from 'lucide-react';

export default function WalletPage() {
    const { hasPermission } = useAuth();
    const [wallet, setWallet] = useState<any>(null);
    const [ledger, setLedger] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showTopup, setShowTopup] = useState(false);
    const [topupAmount, setTopupAmount] = useState('');
    const [topupNotes, setTopupNotes] = useState('');
    const [topupLoading, setTopupLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [walletRes, ledgerRes] = await Promise.all([
                api.get('/petty-cash/wallet'),
                api.get('/petty-cash/ledger', { params: { per_page: 20 } }),
            ]);
            setWallet(walletRes.data);
            setLedger(ledgerRes.data.data || []);
        } catch (err) {
            console.error('Failed to load wallet data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleTopup = async () => {
        const amount = parseInt(topupAmount.replace(/\D/g, ''));
        if (!amount || amount <= 0) {
            setError('Jumlah top up harus lebih dari 0.');
            return;
        }
        setTopupLoading(true);
        setError('');
        try {
            await api.post('/petty-cash/wallet/topup', {
                amount,
                notes: topupNotes || null,
            });
            setShowTopup(false);
            setTopupAmount('');
            setTopupNotes('');
            fetchData();
        } catch (err: any) {
            setError(err.response?.data?.message || 'Gagal top up.');
        } finally {
            setTopupLoading(false);
        }
    };

    if (loading) {
        return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
    }

    const healthPercent = wallet?.balance_percentage || 0;
    const progressColor = wallet?.health === 'healthy' ? 'bg-emerald-500' : wallet?.health === 'warning' ? 'bg-amber-500' : 'bg-red-500';

    return (
        <div className="space-y-6">
            {/* Wallet Card */}
            <div className={`rounded-2xl border-2 p-6 ${getHealthBg(wallet?.health || 'healthy')}`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${wallet?.health === 'healthy' ? 'bg-emerald-100' : wallet?.health === 'warning' ? 'bg-amber-100' : 'bg-red-100'}`}>
                            <Wallet size={28} className={getHealthColor(wallet?.health || 'healthy')} />
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 font-medium">Saldo Kas Kecil</p>
                            <p className={`text-3xl font-bold ${getHealthColor(wallet?.health || 'healthy')}`}>
                                {formatRupiah(wallet?.balance || 0)}
                            </p>
                            <p className="text-sm text-slate-500 mt-1">
                                {healthPercent}% dari target {formatRupiah(wallet?.initial_amount || 0)}
                            </p>
                        </div>
                    </div>
                    {hasPermission('wallet.topup') && (
                        <button
                            onClick={() => setShowTopup(true)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
                        >
                            <TrendingUp size={16} />
                            Top Up Saldo
                        </button>
                    )}
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                    <div className="w-full bg-white/60 rounded-full h-2.5">
                        <div className={`h-2.5 rounded-full transition-all ${progressColor}`} style={{ width: `${Math.min(100, healthPercent)}%` }} />
                    </div>
                    <div className="flex justify-between mt-1.5 text-xs text-slate-500">
                        <span>Critical ≤{wallet?.threshold_critical_percent}%</span>
                        <span>Warning ≤{wallet?.threshold_warning_percent}%</span>
                        <span>Healthy &gt;{wallet?.threshold_warning_percent}%</span>
                    </div>
                </div>
            </div>

            {/* Top Up Modal */}
            {showTopup && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-slate-800">Top Up Saldo Kas Kecil</h3>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Jumlah (Rp) *</label>
                            <input
                                type="number"
                                value={topupAmount}
                                onChange={(e) => setTopupAmount(e.target.value)}
                                placeholder="0"
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Catatan</label>
                            <input
                                type="text"
                                value={topupNotes}
                                onChange={(e) => setTopupNotes(e.target.value)}
                                placeholder="Opsional"
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                            />
                        </div>
                        {error && <div className="text-red-600 text-sm">{error}</div>}
                        <div className="flex gap-3 pt-2">
                            <button onClick={() => { setShowTopup(false); setError(''); }} className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-600 transition">Batal</button>
                            <button onClick={handleTopup} disabled={topupLoading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50">
                                {topupLoading ? 'Memproses...' : 'Top Up'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Ledger History */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-5 py-4 border-b border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-700">Riwayat Mutasi</h3>
                </div>
                {ledger.length === 0 ? (
                    <div className="flex items-center justify-center h-32 text-slate-400 text-sm">Belum ada mutasi</div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {ledger.map((entry: any) => (
                            <div key={entry.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50/50 transition">
                                <div className={`p-1.5 rounded-lg ${entry.direction === 'IN' ? 'bg-emerald-50' : 'bg-red-50'}`}>
                                    {entry.direction === 'IN' ? (
                                        <ArrowUpCircle size={18} className="text-emerald-600" />
                                    ) : (
                                        <ArrowDownCircle size={18} className="text-red-600" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-slate-800">
                                        {entry.reference_type === 'TOPUP' ? 'Top Up Saldo' : `Pembayaran ${entry.notes || ''}`}
                                    </p>
                                    <p className="text-xs text-slate-500">{entry.creator?.name} • {formatDateTime(entry.created_at)}</p>
                                </div>
                                <div className="text-right">
                                    <p className={`text-sm font-semibold ${entry.direction === 'IN' ? 'text-emerald-600' : 'text-red-600'}`}>
                                        {entry.direction === 'IN' ? '+' : '-'}{formatRupiah(entry.amount)}
                                    </p>
                                    <p className="text-xs text-slate-500">Saldo: {formatRupiah(entry.balance_after)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
