'use client';

import { useEffect, useState, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { formatRupiah, formatDate, formatDateTime, getStatusColor, getStatusLabel } from '@/lib/utils';
import SignaturePad from 'signature_pad';
import { ArrowLeft, Download, Check, XCircle, CreditCard } from 'lucide-react';
import Link from 'next/link';

export default function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const { user, hasRole } = useAuth();
    const router = useRouter();
    const [request, setRequest] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState('');
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showPayModal, setShowPayModal] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');
    const sigCanvasRef = useRef<HTMLCanvasElement>(null);
    const sigPadRef = useRef<SignaturePad | null>(null);
    const paymentFileRef = useRef<HTMLInputElement>(null);
    const [paymentMethod, setPaymentMethod] = useState('');
    const [paymentReference, setPaymentReference] = useState('');

    useEffect(() => {
        fetchRequest();
    }, [id]);

    useEffect(() => {
        if (showApproveModal && sigCanvasRef.current && !sigPadRef.current) {
            sigPadRef.current = new SignaturePad(sigCanvasRef.current, {
                backgroundColor: 'rgb(255, 255, 255)',
                penColor: 'rgb(0, 0, 0)',
            });
        }
    }, [showApproveModal]);

    const fetchRequest = async () => {
        try {
            const res = await api.get(`/petty-cash/requests/${id}`);
            setRequest(res.data);
        } catch (err) {
            console.error('Failed to fetch request:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async () => {
        if (!sigPadRef.current || sigPadRef.current.isEmpty()) {
            setError('Tanda tangan owner wajib diisi.');
            return;
        }
        setActionLoading(true);
        setError('');
        try {
            await api.post(`/petty-cash/requests/${id}/approve`, {
                owner_signature: sigPadRef.current.toDataURL('image/png'),
            });
            fetchRequest();
            setShowApproveModal(false);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Gagal approve.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReject = async () => {
        if (!rejectionReason.trim()) {
            setError('Alasan reject wajib diisi.');
            return;
        }
        setActionLoading(true);
        setError('');
        try {
            await api.post(`/petty-cash/requests/${id}/reject`, {
                rejection_reason: rejectionReason,
            });
            fetchRequest();
            setShowRejectModal(false);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Gagal reject.');
        } finally {
            setActionLoading(false);
        }
    };

    const handlePay = async () => {
        const file = paymentFileRef.current?.files?.[0];
        if (!file) {
            setError('Bukti pembayaran wajib diupload.');
            return;
        }
        setActionLoading(true);
        setError('');
        try {
            const formData = new FormData();
            formData.append('payment_proof', file);
            if (paymentMethod) formData.append('payment_method', paymentMethod);
            if (paymentReference) formData.append('payment_reference', paymentReference);

            await api.post(`/petty-cash/requests/${id}/pay`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            fetchRequest();
            setShowPayModal(false);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Gagal membayar.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDownloadVoucher = async () => {
        try {
            const token = localStorage.getItem('token');
            const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
            const res = await fetch(`${baseUrl}/petty-cash/requests/${id}/voucher`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Download gagal');
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `voucher_${request?.pc_no || 'download'}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            setError('Gagal download voucher.');
        }
    };

    if (loading) {
        return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
    }

    if (!request) {
        return <div className="text-center text-slate-500 py-20">Request tidak ditemukan.</div>;
    }

    const canApprove = request.status === 'submitted' && hasRole('Owner') && user?.id !== request.requester_id;
    const canReject = request.status === 'submitted' && hasRole('Owner') && user?.id !== request.requester_id;
    const canPay = request.status === 'approved' && (hasRole('Accountant') || hasRole('Admin'));
    const canDownloadVoucher = ['approved', 'paid'].includes(request.status);

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <Link href="/requests" className="p-2 rounded-lg hover:bg-slate-100 transition">
                    <ArrowLeft size={20} className="text-slate-600" />
                </Link>
                <div className="flex-1">
                    <h2 className="text-xl font-bold text-slate-800">{request.pc_no}</h2>
                    <p className="text-sm text-slate-500">Detail Pengajuan Kas Kecil</p>
                </div>
                <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
                    {getStatusLabel(request.status)}
                </span>
            </div>

            {/* Detail Card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
                    {[
                        { label: 'No. PC', value: request.pc_no },
                        { label: 'Tanggal', value: formatDate(request.date) },
                        { label: 'Requester', value: request.requester?.name || '-' },
                        { label: 'Divisi', value: request.division?.name || '-' },
                        { label: 'Kategori', value: request.category?.name || '-' },
                        { label: 'Nominal', value: formatRupiah(request.amount), highlight: true },
                        { label: 'Nama Bank', value: request.bank_name || '-' },
                        { label: 'No. Rekening', value: request.bank_account_no || '-' },
                    ].map((item, i) => (
                        <div key={i} className="px-5 py-3 border-b border-slate-100">
                            <p className="text-xs text-slate-500 font-medium">{item.label}</p>
                            <p className={`text-sm mt-0.5 ${item.highlight ? 'font-bold text-blue-600 text-lg' : 'text-slate-800'}`}>{item.value}</p>
                        </div>
                    ))}
                </div>
                <div className="px-5 py-3 border-b border-slate-100">
                    <p className="text-xs text-slate-500 font-medium">Keperluan</p>
                    <p className="text-sm mt-0.5 text-slate-800">{request.purpose}</p>
                </div>

                {/* Signatures */}
                {request.requester_signature_url && (
                    <div className="px-5 py-3 border-b border-slate-100">
                        <p className="text-xs text-slate-500 font-medium mb-2">Tanda Tangan Requester</p>
                        <img src={request.requester_signature_url} alt="Requester Signature" className="max-h-16 border rounded" />
                        <p className="text-xs text-slate-400 mt-1">{request.submitted_at && formatDateTime(request.submitted_at)}</p>
                    </div>
                )}
                {request.owner_signature_url && (
                    <div className="px-5 py-3 border-b border-slate-100">
                        <p className="text-xs text-slate-500 font-medium mb-2">Tanda Tangan Owner</p>
                        <img src={request.owner_signature_url} alt="Owner Signature" className="max-h-16 border rounded" />
                        <p className="text-xs text-slate-400 mt-1">{request.approver?.name} • {request.approved_at && formatDateTime(request.approved_at)}</p>
                    </div>
                )}

                {/* Rejection reason */}
                {request.status === 'rejected' && (
                    <div className="px-5 py-3 border-b border-slate-100 bg-red-50">
                        <p className="text-xs text-red-600 font-medium">Alasan Reject</p>
                        <p className="text-sm mt-0.5 text-red-800">{request.rejection_reason}</p>
                        <p className="text-xs text-red-400 mt-1">{request.rejector?.name} • {request.rejected_at && formatDateTime(request.rejected_at)}</p>
                    </div>
                )}

                {/* Payment info */}
                {request.status === 'paid' && (
                    <div className="px-5 py-3 border-b border-slate-100 bg-blue-50">
                        <p className="text-xs text-blue-600 font-medium mb-1">Info Pembayaran</p>
                        <p className="text-sm text-slate-800">Dibayar oleh: {request.payer?.name || '-'}</p>
                        <p className="text-sm text-slate-800">Metode: {request.payment_method || '-'}</p>
                        <p className="text-sm text-slate-800">Referensi: {request.payment_reference || '-'}</p>
                        <p className="text-xs text-blue-400 mt-1">{request.paid_at && formatDateTime(request.paid_at)}</p>
                        {request.payment_proof_url && (
                            <div className="mt-2">
                                <p className="text-xs text-blue-600 font-medium mb-1">📎 Bukti Pembayaran</p>
                                <img src={request.payment_proof_url} alt="Payment Proof" className="max-h-40 border rounded" />
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Action Buttons */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
            )}

            <div className="flex flex-wrap gap-3">
                {canApprove && (
                    <button onClick={() => setShowApproveModal(true)} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition shadow-sm">
                        <Check size={16} /> Approve
                    </button>
                )}
                {canReject && (
                    <button onClick={() => setShowRejectModal(true)} className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition shadow-sm">
                        <XCircle size={16} /> Reject
                    </button>
                )}
                {canPay && (
                    <button onClick={() => setShowPayModal(true)} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition shadow-sm">
                        <CreditCard size={16} /> Bayar
                    </button>
                )}
                {canDownloadVoucher && (
                    <button onClick={handleDownloadVoucher} className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition">
                        <Download size={16} /> Download Voucher
                    </button>
                )}
            </div>

            {/* Approve Modal */}
            {showApproveModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-slate-800">Approve Request</h3>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Tanda Tangan Owner *</label>
                            <div className="border border-slate-200 rounded-lg overflow-hidden">
                                <canvas ref={sigCanvasRef} width={400} height={120} className="w-full cursor-crosshair" style={{ touchAction: 'none' }} />
                            </div>
                            <button type="button" onClick={() => sigPadRef.current?.clear()} className="mt-1 text-xs text-blue-600">Hapus</button>
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setShowApproveModal(false)} className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-600 transition">Batal</button>
                            <button onClick={handleApprove} disabled={actionLoading} className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50">
                                {actionLoading ? 'Memproses...' : 'Approve'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Reject Modal */}
            {showRejectModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-slate-800">Reject Request</h3>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Alasan Reject *</label>
                            <textarea
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                rows={3}
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/30 resize-none"
                                placeholder="Jelaskan alasan penolakan..."
                            />
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setShowRejectModal(false)} className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-600 transition">Batal</button>
                            <button onClick={handleReject} disabled={actionLoading} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50">
                                {actionLoading ? 'Memproses...' : 'Reject'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Pay Modal */}
            {showPayModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-slate-800">Proses Pembayaran</h3>
                        <p className="text-sm text-slate-600">Nominal: <span className="font-semibold text-blue-600">{formatRupiah(request.amount)}</span></p>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Bukti Pembayaran *</label>
                            <input ref={paymentFileRef} type="file" accept="image/*,.pdf" className="w-full text-sm border border-slate-200 rounded-lg p-2" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Metode</label>
                                <input type="text" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="Transfer" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Referensi</label>
                                <input type="text" value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder="No. Ref" className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm" />
                            </div>
                        </div>
                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setShowPayModal(false)} className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium text-slate-600 transition">Batal</button>
                            <button onClick={handlePay} disabled={actionLoading} className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50">
                                {actionLoading ? 'Memproses...' : 'Bayar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
