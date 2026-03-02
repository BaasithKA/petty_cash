'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { formatRupiah, formatDate, getStatusColor, getStatusLabel } from '@/lib/utils';
import Link from 'next/link';
import { Plus, Search, Filter } from 'lucide-react';

interface PettyCashRequest {
    id: number;
    pc_no: string;
    date: string;
    purpose: string;
    amount: number;
    status: string;
    requester?: { id: number; name: string };
    division?: { id: number; name: string };
    category?: { id: number; name: string };
    created_at: string;
}

export default function RequestsPage() {
    const { hasPermission, hasRole } = useAuth();
    const [requests, setRequests] = useState<PettyCashRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(1);
    const [meta, setMeta] = useState<any>(null);

    useEffect(() => {
        fetchRequests();
    }, [page, statusFilter]);

    const fetchRequests = async () => {
        try {
            const params: any = { page, per_page: 15, type: 'request' };
            if (statusFilter) params.status = statusFilter;
            if (search) params.search = search;

            const res = await api.get('/petty-cash/requests', { params });
            setRequests(res.data.data);
            setMeta(res.data);
        } catch (err) {
            console.error('Failed to fetch requests:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setPage(1);
        fetchRequests();
    };

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="text-xl font-bold text-slate-800">Daftar Pengajuan Kas Kecil</h2>
                {hasPermission('request.create_draft') && (
                    <Link
                        href="/requests/new"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
                    >
                        <Plus size={16} />
                        Buat Pengajuan
                    </Link>
                )}
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="flex flex-col sm:flex-row gap-3">
                    <form onSubmit={handleSearch} className="flex-1 flex gap-2">
                        <div className="relative flex-1">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari no PC atau keperluan..."
                                className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-600 transition"
                        >
                            Cari
                        </button>
                    </form>

                    <select
                        value={statusFilter}
                        onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                        className="px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    >
                        <option value="">Semua Status</option>
                        <option value="draft">Draft</option>
                        <option value="submitted">Submitted</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                        <option value="paid">Paid</option>
                        <option value="reimbursed">Reimbursed</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center h-48">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
                    </div>
                ) : requests.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-slate-400">
                        <FileText size={40} className="mb-2 opacity-50" />
                        <p className="text-sm">Belum ada pengajuan</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200">
                                    <th className="text-left px-4 py-3 font-medium text-slate-600">No PC</th>
                                    <th className="text-left px-4 py-3 font-medium text-slate-600">Tanggal</th>
                                    <th className="text-left px-4 py-3 font-medium text-slate-600 hidden md:table-cell">Requester</th>
                                    <th className="text-left px-4 py-3 font-medium text-slate-600 hidden lg:table-cell">Divisi</th>
                                    <th className="text-left px-4 py-3 font-medium text-slate-600">Keperluan</th>
                                    <th className="text-right px-4 py-3 font-medium text-slate-600">Nominal</th>
                                    <th className="text-center px-4 py-3 font-medium text-slate-600">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {requests.map((req) => (
                                    <tr key={req.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition">
                                        <td className="px-4 py-3">
                                            <Link href={`/requests/${req.id}`} className="text-blue-600 hover:text-blue-700 font-medium">
                                                {req.pc_no}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600">{formatDate(req.date)}</td>
                                        <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{req.requester?.name || '-'}</td>
                                        <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">{req.division?.name || '-'}</td>
                                        <td className="px-4 py-3 text-slate-600 max-w-48 truncate">{req.purpose}</td>
                                        <td className="px-4 py-3 text-right font-medium text-slate-800">{formatRupiah(req.amount)}</td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(req.status)}`}>
                                                {getStatusLabel(req.status)}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {meta && meta.last_page > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
                        <p className="text-xs text-slate-500">
                            Hal {meta.current_page} dari {meta.last_page} ({meta.total} data)
                        </p>
                        <div className="flex gap-1">
                            <button
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                disabled={page === 1}
                                className="px-3 py-1 rounded text-xs font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-50 transition"
                            >
                                ←
                            </button>
                            <button
                                onClick={() => setPage(p => Math.min(meta.last_page, p + 1))}
                                disabled={page === meta.last_page}
                                className="px-3 py-1 rounded text-xs font-medium bg-slate-100 hover:bg-slate-200 disabled:opacity-50 transition"
                            >
                                →
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function FileText({ size, className }: { size: number; className?: string }) {
    return (
        <svg width={size} height={size} className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
    );
}
