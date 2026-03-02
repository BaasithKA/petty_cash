'use client';

import { useEffect, useState, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '@/lib/api';
import { ArrowLeft, Save, Image } from 'lucide-react';
import Link from 'next/link';

const schema = z.object({
    date: z.string().min(1, 'Tanggal wajib diisi'),
    division_id: z.string().min(1, 'Divisi wajib dipilih'),
    category_id: z.string().min(1, 'Kategori wajib dipilih'),
    purpose: z.string().min(1, 'Keperluan wajib diisi').max(500),
    amount: z.string().min(1, 'Nominal wajib diisi'),
    bank_name: z.string().min(2, 'Nama bank minimal 2 karakter').max(100),
    bank_account_no: z.string().regex(/^[0-9]+$/, 'Hanya angka').min(6, 'Minimal 6 digit').max(30),
    reimbursement_notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function EditRequestPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const [divisions, setDivisions] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [error, setError] = useState('');
    const [requestData, setRequestData] = useState<any>(null);
    const receiptFilesRef = useRef<HTMLInputElement>(null);

    const { register, handleSubmit, formState: { errors }, reset } = useForm<FormData>({
        resolver: zodResolver(schema),
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [reqRes, divRes, catRes] = await Promise.all([
                api.get(`/petty-cash/requests/${id}`),
                api.get('/divisions'),
                api.get('/expense-categories'),
            ]);
            const req = reqRes.data;
            setRequestData(req);
            setDivisions(divRes.data);
            setCategories(catRes.data);

            // Pre-fill form
            reset({
                date: req.date?.split('T')[0] || '',
                division_id: String(req.division_id),
                category_id: String(req.category_id),
                purpose: req.purpose || '',
                amount: String(req.amount),
                bank_name: req.bank_name || '',
                bank_account_no: req.bank_account_no || '',
                reimbursement_notes: req.reimbursement_notes || '',
            });
        } catch (err) {
            console.error('Failed to load data:', err);
        } finally {
            setFetching(false);
        }
    };

    const onSubmit = async (data: FormData) => {
        setError('');
        setLoading(true);

        try {
            const isReimbursement = requestData?.type === 'reimbursement';
            const files = receiptFilesRef.current?.files;

            if (isReimbursement && files && files.length > 0) {
                // Use multipart for file upload
                const formData = new FormData();
                formData.append('date', data.date);
                formData.append('division_id', data.division_id);
                formData.append('category_id', data.category_id);
                formData.append('purpose', data.purpose);
                formData.append('amount', data.amount.replace(/\D/g, ''));
                formData.append('bank_name', data.bank_name);
                formData.append('bank_account_no', data.bank_account_no);
                formData.append('reimbursement_notes', data.reimbursement_notes || '');
                Array.from(files).forEach((file) => {
                    formData.append('receipt_proofs[]', file);
                });
                formData.append('_method', 'PUT');
                await api.post(`/petty-cash/requests/${id}`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            } else {
                // Simple JSON update
                await api.put(`/petty-cash/requests/${id}`, {
                    ...data,
                    amount: parseInt(data.amount.replace(/\D/g, '')),
                    division_id: parseInt(data.division_id),
                    category_id: parseInt(data.category_id),
                });
            }

            router.push(`/requests/${id}`);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Terjadi kesalahan.');
        } finally {
            setLoading(false);
        }
    };

    if (fetching) {
        return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>;
    }

    if (!requestData || requestData.status !== 'draft') {
        return <div className="text-center text-slate-500 py-20">Hanya draft yang dapat diedit.</div>;
    }

    const isReimbursement = requestData.type === 'reimbursement';
    const accentColor = isReimbursement ? 'purple' : 'blue';
    const backUrl = isReimbursement ? '/reimbursement' : '/requests';

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <Link href={`/requests/${id}`} className="p-2 rounded-lg hover:bg-slate-100 transition">
                    <ArrowLeft size={20} className="text-slate-600" />
                </Link>
                <h2 className="text-xl font-bold text-slate-800">
                    Edit {isReimbursement ? 'Reimbursement' : 'Pengajuan'} — {requestData.pc_no}
                </h2>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal *</label>
                        <input
                            type="date"
                            {...register('date')}
                            className={`w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-${accentColor}-500/30 focus:border-${accentColor}-400`}
                        />
                        {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nominal (Rp) *</label>
                        <input
                            type="number"
                            {...register('amount')}
                            className={`w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-${accentColor}-500/30 focus:border-${accentColor}-400`}
                        />
                        {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>}
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Divisi *</label>
                        <select
                            {...register('division_id')}
                            className={`w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-${accentColor}-500/30 focus:border-${accentColor}-400`}
                        >
                            <option value="">Pilih Divisi</option>
                            {divisions.map(d => (
                                <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                        </select>
                        {errors.division_id && <p className="text-red-500 text-xs mt-1">{errors.division_id.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Kategori *</label>
                        <select
                            {...register('category_id')}
                            className={`w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-${accentColor}-500/30 focus:border-${accentColor}-400`}
                        >
                            <option value="">Pilih Kategori</option>
                            {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                        {errors.category_id && <p className="text-red-500 text-xs mt-1">{errors.category_id.message}</p>}
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Keperluan *</label>
                    <textarea
                        {...register('purpose')}
                        rows={3}
                        placeholder="Jelaskan keperluan pengeluaran..."
                        className={`w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-${accentColor}-500/30 focus:border-${accentColor}-400 resize-none`}
                    />
                    {errors.purpose && <p className="text-red-500 text-xs mt-1">{errors.purpose.message}</p>}
                </div>

                {/* Reimbursement-only fields */}
                {isReimbursement && (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Catatan Reimbursement</label>
                            <textarea
                                {...register('reimbursement_notes')}
                                rows={2}
                                placeholder="Detail pengeluaran..."
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400 resize-none"
                            />
                        </div>

                        {/* Current receipts */}
                        {requestData.reimbursement_proofs?.length > 0 && (
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Bukti Saat Ini</label>
                                <div className="flex flex-wrap gap-2">
                                    {requestData.reimbursement_proofs.map((proof: any, i: number) => (
                                        <img key={proof.id || i} src={proof.url} alt={proof.name} className="max-h-24 border rounded shadow-sm" />
                                    ))}
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                <span className="flex items-center gap-1"><Image size={14} /> Ganti Bukti Pengeluaran (opsional, maks 5 file)</span>
                            </label>
                            <input
                                ref={receiptFilesRef}
                                type="file"
                                accept="image/*,.pdf"
                                multiple
                                className="w-full text-sm border border-slate-200 rounded-lg p-2 file:mr-3 file:px-3 file:py-1 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                            />
                            <p className="text-xs text-slate-400 mt-1">Upload file baru untuk mengganti bukti yang ada. Kosongkan jika tidak ingin mengubah.</p>
                        </div>
                    </>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nama Bank *</label>
                        <input
                            type="text"
                            {...register('bank_name')}
                            placeholder="Contoh: BCA, Mandiri"
                            className={`w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-${accentColor}-500/30 focus:border-${accentColor}-400`}
                        />
                        {errors.bank_name && <p className="text-red-500 text-xs mt-1">{errors.bank_name.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">No. Rekening *</label>
                        <input
                            type="text"
                            {...register('bank_account_no')}
                            placeholder="123456789"
                            className={`w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-${accentColor}-500/30 focus:border-${accentColor}-400`}
                        />
                        {errors.bank_account_no && <p className="text-red-500 text-xs mt-1">{errors.bank_account_no.message}</p>}
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                <div className="flex gap-3 pt-2">
                    <Link
                        href={`/requests/${id}`}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition"
                    >
                        Batal
                    </Link>
                    <button
                        type="submit"
                        disabled={loading}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-${accentColor}-600 hover:bg-${accentColor}-700 text-white rounded-lg text-sm font-medium transition shadow-sm disabled:opacity-50`}
                    >
                        <Save size={16} />
                        {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                </div>
            </form>
        </div>
    );
}
