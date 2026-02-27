'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/lib/auth';

interface LoginForm {
    email: string;
    password: string;
}

export default function LoginPage() {
    const { login } = useAuth();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>();

    const onSubmit = async (data: LoginForm) => {
        setError('');
        setLoading(true);
        try {
            await login(data.email, data.password);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Login gagal. Periksa email dan password.');
        } finally {
            setLoading(false);
        }
    };

    const demoAccounts = [
        { role: 'Admin', email: 'admin@ufuk.co.id' },
        { role: 'Requester', email: 'requester@ufuk.co.id' },
        { role: 'Owner', email: 'owner@ufuk.co.id' },
        { role: 'Finance', email: 'finance@ufuk.co.id' },
    ];

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4">
            <div className="w-full max-w-md">
                {/* Logo / Branding */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-emerald-400 mb-4 shadow-lg shadow-blue-500/20">
                        <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-white">Petty Cash</h1>
                    <p className="text-blue-200/70 text-sm mt-1">PT. UFUK Hijau Energi</p>
                </div>

                {/* Login Card */}
                <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/10 p-8 shadow-2xl">
                    <h2 className="text-xl font-semibold text-white mb-6">Masuk ke Sistem</h2>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-blue-100 mb-1.5">Email</label>
                            <input
                                {...register('email', { required: 'Email wajib diisi' })}
                                type="email"
                                className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent transition"
                                placeholder="email@ufuk.co.id"
                            />
                            {errors.email && <p className="text-red-300 text-xs mt-1">{errors.email.message}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-blue-100 mb-1.5">Password</label>
                            <input
                                {...register('password', { required: 'Password wajib diisi' })}
                                type="password"
                                className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-blue-200/50 focus:outline-none focus:ring-2 focus:ring-blue-400/50 focus:border-transparent transition"
                                placeholder="••••••••"
                            />
                            {errors.password && <p className="text-red-300 text-xs mt-1">{errors.password.message}</p>}
                        </div>

                        {error && (
                            <div className="bg-red-500/20 border border-red-400/30 text-red-200 text-sm px-4 py-2.5 rounded-xl">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                                    Memproses...
                                </span>
                            ) : 'Masuk'}
                        </button>
                    </form>
                </div>

                {/* Demo Accounts */}
                <div className="mt-6 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 p-4">
                    <p className="text-xs text-blue-200/60 font-medium mb-3 uppercase tracking-wider">Demo Accounts (password: password123)</p>
                    <div className="grid grid-cols-2 gap-2">
                        {demoAccounts.map((acc) => (
                            <button
                                key={acc.email}
                                onClick={() => {
                                    const emailInput = document.querySelector('input[type="email"]') as HTMLInputElement;
                                    const passInput = document.querySelector('input[type="password"]') as HTMLInputElement;
                                    if (emailInput) emailInput.value = acc.email;
                                    if (passInput) passInput.value = 'password123';
                                }}
                                className="text-left px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition"
                            >
                                <p className="text-xs font-medium text-blue-100">{acc.role}</p>
                                <p className="text-xs text-blue-200/50 truncate">{acc.email}</p>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
