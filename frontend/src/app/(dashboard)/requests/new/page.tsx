'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '@/lib/api';
import SignaturePad from 'signature_pad';
import { ArrowLeft, Send, Save } from 'lucide-react';
import Link from 'next/link';

const schema = z.object({
    date: z.string().min(1, 'Tanggal wajib diisi'),
    division_id: z.string().min(1, 'Divisi wajib dipilih'),
    category_id: z.string().min(1, 'Kategori wajib dipilih'),
    purpose: z.string().min(1, 'Keperluan wajib diisi').max(500),
    amount: z.string().min(1, 'Nominal wajib diisi'),
    bank_name: z.string().min(2, 'Nama bank minimal 2 karakter').max(100),
    bank_account_no: z.string().regex(/^[0-9]+$/, 'Hanya angka').min(6, 'Minimal 6 digit').max(30),
});

type FormData = z.infer<typeof schema>;

export default function NewRequestPage() {
    const router = useRouter();
    const [divisions, setDivisions] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const sigCanvasRef = useRef<HTMLCanvasElement>(null);
    const sigPadRef = useRef<SignaturePad | null>(null);

    const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
        resolver: zodResolver(schema),
    });

    useEffect(() => {
        fetchMasterData();
        if (sigCanvasRef.current) {
            sigPadRef.current = new SignaturePad(sigCanvasRef.current, {
                backgroundColor: 'rgb(255, 255, 255)',
                penColor: 'rgb(0, 0, 0)',
            });
        }
    }, []);

    const fetchMasterData = async () => {
        try {
            const [divRes, catRes] = await Promise.all([
                api.get('/divisions'),
                api.get('/expense-categories'),
            ]);
            setDivisions(divRes.data);
            setCategories(catRes.data);
        } catch (err) {
            console.error('Failed to load master data:', err);
        }
    };

    const onSubmit = async (data: FormData, action: 'draft' | 'submit') => {
        setError('');
        setLoading(true);

        try {
            // Create draft first
            const draftRes = await api.post('/petty-cash/requests', {
                ...data,
                amount: parseInt(data.amount.replace(/\D/g, '')),
                division_id: parseInt(data.division_id),
                category_id: parseInt(data.category_id),
            });

            const requestId = draftRes.data.request.id;

            if (action === 'submit') {
                // Check signature
                if (!sigPadRef.current || sigPadRef.current.isEmpty()) {
                    setError('Tanda tangan wajib diisi sebelum submit.');
                    setLoading(false);
                    return;
                }

                const signatureData = sigPadRef.current.toDataURL('image/png');
                await api.post(`/petty-cash/requests/${requestId}/submit`, {
                    requester_signature: signatureData,
                });
            }

            router.push('/requests');
        } catch (err: any) {
            setError(err.response?.data?.message || 'Terjadi kesalahan.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
                <Link href="/requests" className="p-2 rounded-lg hover:bg-slate-100 transition">
                    <ArrowLeft size={20} className="text-slate-600" />
                </Link>
                <h2 className="text-xl font-bold text-slate-800">Buat Pengajuan Baru</h2>
            </div>

            <form className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal *</label>
                        <input
                            type="date"
                            {...register('date')}
                            defaultValue={new Date().toISOString().split('T')[0]}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                        />
                        {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nominal (Rp) *</label>
                        <input
                            type="number"
                            {...register('amount')}
                            placeholder="0"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                        />
                        {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>}
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Divisi *</label>
                        <select
                            {...register('division_id')}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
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
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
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
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 resize-none"
                    />
                    {errors.purpose && <p className="text-red-500 text-xs mt-1">{errors.purpose.message}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Nama Bank *</label>
                        <input
                            type="text"
                            {...register('bank_name')}
                            placeholder="Contoh: BCA, Mandiri"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                        />
                        {errors.bank_name && <p className="text-red-500 text-xs mt-1">{errors.bank_name.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">No. Rekening *</label>
                        <input
                            type="text"
                            {...register('bank_account_no')}
                            placeholder="123456789"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                        />
                        {errors.bank_account_no && <p className="text-red-500 text-xs mt-1">{errors.bank_account_no.message}</p>}
                    </div>
                </div>

                {/* Signature Pad */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Tanda Tangan Requester</label>
                    <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                        <canvas
                            ref={sigCanvasRef}
                            width={500}
                            height={150}
                            className="w-full cursor-crosshair"
                            style={{ touchAction: 'none' }}
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => sigPadRef.current?.clear()}
                        className="mt-1 text-xs text-blue-600 hover:text-blue-700"
                    >
                        Hapus tanda tangan
                    </button>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                        type="button"
                        onClick={handleSubmit((data) => onSubmit(data, 'draft'))}
                        disabled={loading}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition disabled:opacity-50"
                    >
                        <Save size={16} />
                        Simpan Draft
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit((data) => onSubmit(data, 'submit'))}
                        disabled={loading}
                        className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition shadow-sm disabled:opacity-50"
                    >
                        <Send size={16} />
                        Submit Pengajuan
                    </button>
                </div>
            </form>
        </div>
    );
}
