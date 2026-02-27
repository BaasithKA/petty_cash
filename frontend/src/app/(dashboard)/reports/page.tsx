'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { formatRupiah, formatDate } from '@/lib/utils';
import { Download, FileText, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function ReportsPage() {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [month, setMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });

    useEffect(() => {
        fetchReport();
    }, [month]);

    const fetchReport = async () => {
        setLoading(true);
        try {
            const res = await api.get('/reports/monthly', { params: { month } });
            setData(res.data);
        } catch (err) {
            console.error('Failed to fetch report:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleExport = (format: 'pdf' | 'excel') => {
        const token = localStorage.getItem('token');
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
        const url = `${baseUrl}/reports/monthly/export/${format}?month=${month}`;

        // Use fetch with auth header to get the file
        fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(res => res.blob())
            .then(blob => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `laporan_${month}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
                a.click();
            })
            .catch(err => console.error('Export failed:', err));
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="text-xl font-bold text-slate-800">Laporan Bulanan</h2>
                <div className="flex items-center gap-3">
                    <input
                        type="month"
                        value={month}
                        onChange={(e) => setMonth(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                    <button
                        onClick={() => handleExport('pdf')}
                        className="flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-sm font-medium transition"
                    >
                        <Download size={14} /> PDF
                    </button>
                    <button
                        onClick={() => handleExport('excel')}
                        className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium transition"
                    >
                        <Download size={14} /> Excel
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
            ) : (
                <>
                    {/* Summary */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                            <p className="text-xs text-slate-500 font-medium uppercase">Total Pengeluaran</p>
                            <p className="text-2xl font-bold text-slate-800 mt-1">{formatRupiah(data?.total_amount || 0)}</p>
                            <p className="text-xs text-slate-500 mt-1">{data?.transaction_count || 0} transaksi</p>
                        </div>
                        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                            <h3 className="text-sm font-semibold text-slate-700 mb-3">Tren 6 Bulan Terakhir</h3>
                            {data?.trend && data.trend.length > 0 ? (
                                <ResponsiveContainer width="100%" height={120}>
                                    <BarChart data={data.trend}>
                                        <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                                        <Tooltip formatter={(value: number) => formatRupiah(value)} />
                                        <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-24 text-slate-400 text-sm">Belum ada data</div>
                            )}
                        </div>
                    </div>

                    {/* Transaction Table */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="px-5 py-4 border-b border-slate-200">
                            <h3 className="text-sm font-semibold text-slate-700">Detail Transaksi</h3>
                        </div>
                        {!data?.transactions || data.transactions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-32 text-slate-400">
                                <FileText size={32} className="mb-2 opacity-50" />
                                <p className="text-sm">Tidak ada transaksi bulan ini</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-50 border-b border-slate-200">
                                            <th className="text-left px-4 py-3 font-medium text-slate-600">No</th>
                                            <th className="text-left px-4 py-3 font-medium text-slate-600">No PC</th>
                                            <th className="text-left px-4 py-3 font-medium text-slate-600">Tgl</th>
                                            <th className="text-left px-4 py-3 font-medium text-slate-600 hidden md:table-cell">Requester</th>
                                            <th className="text-left px-4 py-3 font-medium text-slate-600 hidden lg:table-cell">Divisi</th>
                                            <th className="text-left px-4 py-3 font-medium text-slate-600">Keperluan</th>
                                            <th className="text-right px-4 py-3 font-medium text-slate-600">Nominal</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.transactions.map((tx: any, i: number) => (
                                            <tr key={tx.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                                                <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                                                <td className="px-4 py-3 font-medium text-slate-800">{tx.pc_no}</td>
                                                <td className="px-4 py-3 text-slate-600">{formatDate(tx.date)}</td>
                                                <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{tx.requester?.name || '-'}</td>
                                                <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">{tx.division?.name || '-'}</td>
                                                <td className="px-4 py-3 text-slate-600 max-w-40 truncate">{tx.purpose}</td>
                                                <td className="px-4 py-3 text-right font-medium text-slate-800">{formatRupiah(tx.amount)}</td>
                                            </tr>
                                        ))}
                                        <tr className="bg-slate-50 font-semibold">
                                            <td colSpan={6} className="px-4 py-3 text-right text-slate-700">TOTAL</td>
                                            <td className="px-4 py-3 text-right text-blue-700">{formatRupiah(data.total_amount)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
