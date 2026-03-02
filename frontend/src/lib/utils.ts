export function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

export function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function formatDateTime(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
        draft: 'bg-gray-100 text-gray-700',
        submitted: 'bg-amber-100 text-amber-700',
        approved: 'bg-emerald-100 text-emerald-700',
        rejected: 'bg-red-100 text-red-700',
        paid: 'bg-blue-100 text-blue-700',
        reimbursed: 'bg-purple-100 text-purple-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
}

export function getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
        draft: 'Draft',
        submitted: 'Submitted',
        approved: 'Approved',
        rejected: 'Rejected',
        paid: 'Paid',
        reimbursed: 'Reimbursed',
    };
    return labels[status] || status;
}

export function getHealthColor(health: string): string {
    const colors: Record<string, string> = {
        healthy: 'text-emerald-600',
        warning: 'text-amber-600',
        critical: 'text-red-600',
    };
    return colors[health] || 'text-gray-600';
}

export function getHealthBg(health: string): string {
    const colors: Record<string, string> = {
        healthy: 'bg-emerald-50 border-emerald-200',
        warning: 'bg-amber-50 border-amber-200',
        critical: 'bg-red-50 border-red-200',
    };
    return colors[health] || 'bg-gray-50 border-gray-200';
}
