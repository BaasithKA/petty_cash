'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { formatRupiah, getHealthColor, getHealthBg } from '@/lib/utils';
import { Wallet, FileCheck, Clock, CreditCard, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1'];

interface DashboardData {
    wallet: { balance: number; initial_amount: number; health: string; balance_percentage: number } | null;
    summary: { submitted_count: number; approved_count: number; paid_count: number; total_spent: number };
    by_division: { division: string; total: number }[];
    by_category: { category: string; total: number }[];
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('month');

    useEffect(() => {
        fetchDashboard();
    }, [period]);

    const fetchDashboard = async () => {
        try {
            const now = new Date();
            let from: string, to: string;

            if (period === 'week') {
                const startOfWeek = new Date(now);
                startOfWeek.setDate(now.getDate() - now.getDay());
                from = startOfWeek.toISOString().split('T')[0];
                to = now.toISOString().split('T')[0];
            } else if (period === 'month') {
                from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
                to = now.toISOString().split('T')[0];
            } else {
                from = `${now.getFullYear()}-01-01`;
                to = now.toISOString().split('T')[0];
            }

            const res = await api.get('/dashboard/analytics', { params: { from, to } });
            setData(res.data);
        } catch (err) {
            console.error('Failed to load dashboard:', err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">Selamat datang, {user?.name} 👋</h2>
                    <p className="text-sm text-slate-500">Ringkasan kas kecil Anda hari ini</p>
                </div>
                <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
                    {[
                        { key: 'week', label: 'Minggu Ini' },
                        { key: 'month', label: 'Bulan Ini' },
                        { key: 'year', label: 'Tahun Ini' },
                    ].map((p) => (
                        <button
                            key={p.key}
                            onClick={() => setPeriod(p.key)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${period === p.key ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Wallet Balance */}
                {data?.wallet && (
                    <div className={`rounded-xl border-2 p-4 ${getHealthBg(data.wallet.health)}`}>
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${data.wallet.health === 'healthy' ? 'bg-emerald-100' : data.wallet.health === 'warning' ? 'bg-amber-100' : 'bg-red-100'}`}>
                                <Wallet size={20} className={getHealthColor(data.wallet.health)} />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-slate-500 uppercase">Saldo Kas Kecil</p>
                                <p className={`text-lg font-bold ${getHealthColor(data.wallet.health)}`}>
                                    {formatRupiah(data.wallet.balance)}
                                </p>
                                <p className="text-xs text-slate-500">{data.wallet.balance_percentage}% dari {formatRupiah(data.wallet.initial_amount)}</p>
                            </div>
                        </div>
                    </div>
                )}

                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-amber-50">
                            <Clock size={20} className="text-amber-600" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Menunggu Approval</p>
                            <p className="text-lg font-bold text-slate-800">{data?.summary.submitted_count || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-emerald-50">
                            <FileCheck size={20} className="text-emerald-600" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Sudah Approved</p>
                            <p className="text-lg font-bold text-slate-800">{data?.summary.approved_count || 0}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-50">
                            <TrendingDown size={20} className="text-blue-600" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Total Pengeluaran</p>
                            <p className="text-lg font-bold text-slate-800">{formatRupiah(data?.summary.total_spent || 0)}</p>
                            <p className="text-xs text-slate-500">{data?.summary.paid_count || 0} transaksi</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Bar Chart - By Division */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4">Pengeluaran per Divisi</h3>
                    {data?.by_division && data.by_division.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart data={data.by_division}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="division" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}Jt`} />
                                <Tooltip formatter={(value: number) => formatRupiah(value)} />
                                <Bar dataKey="total" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex items-center justify-center h-64 text-slate-400 text-sm">Belum ada data</div>
                    )}
                </div>

                {/* Donut Chart - By Category */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <h3 className="text-sm font-semibold text-slate-700 mb-4">Pengeluaran per Kategori</h3>
                    {data?.by_category && data.by_category.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie
                                    data={data.by_category}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={3}
                                    dataKey="total"
                                    nameKey="category"
                                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                                    labelLine={false}
                                >
                                    {data.by_category.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: number) => formatRupiah(value)} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex items-center justify-center h-64 text-slate-400 text-sm">Belum ada data</div>
                    )}
                </div>
            </div>
        </div>
    );
}
