'use client';

import { useAuth } from '@/lib/auth';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    LayoutDashboard, FileText, Wallet, BarChart3, LogOut, Menu, X, ChevronDown, User, Receipt
} from 'lucide-react';

const navItems = [
    { href: '/', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard.analytics' },
    { href: '/requests', label: 'Pengajuan', icon: FileText, permission: null },
    { href: '/reimbursement', label: 'Reimbursement', icon: Receipt, permission: null },
    { href: '/wallet', label: 'Saldo Kas Kecil', icon: Wallet, permission: 'wallet.view' },
    { href: '/reports', label: 'Laporan', icon: BarChart3, permission: 'report.view' },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, loading, logout, hasPermission } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
        // Redirect Requesters away from dashboard/wallet to requests page
        if (!loading && user && !hasPermission('dashboard.analytics') && pathname === '/') {
            router.replace('/requests');
        }
        if (!loading && user && !hasPermission('wallet.view') && pathname === '/wallet') {
            router.replace('/requests');
        }
    }, [user, loading, router, pathname, hasPermission]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
                    <p className="text-slate-500 text-sm">Memuat...</p>
                </div>
            </div>
        );
    }

    if (!user) return null;

    const filteredNav = navItems.filter(item =>
        !item.permission || hasPermission(item.permission)
    );

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Mobile overlay */}
            {sidebarOpen && (
                <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar */}
            <aside className={`fixed top-0 left-0 z-50 h-full w-64 bg-slate-900 transform transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex flex-col h-full">
                    {/* Logo */}
                    <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-700/50">
                        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-emerald-400">
                            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-white font-semibold text-sm">Petty Cash</h2>
                            <p className="text-slate-400 text-xs">UFUK Hijau Energi</p>
                        </div>
                        <button onClick={() => setSidebarOpen(false)} className="lg:hidden ml-auto text-slate-400 hover:text-white">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Nav */}
                    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                        {filteredNav.map((item) => {
                            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${isActive
                                        ? 'bg-blue-600/20 text-blue-400'
                                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                        }`}
                                >
                                    <item.icon size={18} />
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* User section */}
                    <div className="p-3 border-t border-slate-700/50">
                        <div className="flex items-center gap-3 px-3 py-2">
                            <div className="w-8 h-8 rounded-full bg-blue-600/30 flex items-center justify-center">
                                <User size={16} className="text-blue-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm text-white font-medium truncate">{user.name}</p>
                                <p className="text-xs text-slate-400 truncate">{user.roles?.[0] || '-'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main content */}
            <div className="lg:pl-64">
                {/* Topbar */}
                <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200">
                    <div className="flex items-center justify-between px-4 py-3 lg:px-6">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 transition">
                                <Menu size={20} className="text-slate-600" />
                            </button>
                            <h1 className="text-lg font-semibold text-slate-800">
                                {filteredNav.find(n => pathname === n.href || (n.href !== '/' && pathname.startsWith(n.href)))?.label || 'Dashboard'}
                            </h1>
                        </div>

                        <div className="relative">
                            <button
                                onClick={() => setUserMenuOpen(!userMenuOpen)}
                                className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition"
                            >
                                <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center">
                                    <User size={14} className="text-blue-600" />
                                </div>
                                <span className="hidden sm:block text-sm font-medium text-slate-700">{user.name}</span>
                                <ChevronDown size={14} className="text-slate-400" />
                            </button>

                            {userMenuOpen && (
                                <div className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-50">
                                    <div className="px-3 py-2 border-b border-slate-100">
                                        <p className="text-sm font-medium text-slate-800">{user.name}</p>
                                        <p className="text-xs text-slate-500">{user.email}</p>
                                    </div>
                                    <button
                                        onClick={() => { setUserMenuOpen(false); logout(); }}
                                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition"
                                    >
                                        <LogOut size={14} />
                                        Keluar
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* Page content */}
                <main className="p-4 lg:p-6">
                    {children}
                </main>
            </div>
        </div>
    );
}
