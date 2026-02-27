<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Laporan Bulanan {{ $month }}</title>
    <style>
        body { font-family: 'DejaVu Sans', sans-serif; font-size: 11px; color: #333; margin: 20px; }
        .header { text-align: center; margin-bottom: 15px; }
        .header h1 { color: #1a365d; margin: 0; font-size: 16px; }
        .header h2 { color: #4a5568; margin: 5px 0; font-size: 13px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th { background: #1a365d; color: white; padding: 6px; text-align: left; font-size: 10px; }
        td { padding: 5px 6px; border-bottom: 1px solid #e2e8f0; font-size: 10px; }
        tr:nth-child(even) { background: #f7fafc; }
        .total-row { font-weight: bold; background: #edf2f7; font-size: 11px; }
        .amount { text-align: right; }
        .footer { text-align: center; margin-top: 15px; font-size: 9px; color: #999; }
    </style>
</head>
<body>
    <div class="header">
        <h1>PT. UFUK HIJAU ENERGI</h1>
        <h2>Laporan Pengeluaran Kas Kecil — {{ \Carbon\Carbon::parse($month . '-01')->format('F Y') }}</h2>
    </div>

    <table>
        <thead>
            <tr>
                <th>No</th>
                <th>PC No</th>
                <th>Tgl</th>
                <th>Requester</th>
                <th>Divisi</th>
                <th>Kategori</th>
                <th>Keperluan</th>
                <th class="amount">Nominal</th>
            </tr>
        </thead>
        <tbody>
            @foreach($transactions as $i => $tx)
            <tr>
                <td>{{ $i + 1 }}</td>
                <td>{{ $tx->pc_no }}</td>
                <td>{{ $tx->date->format('d/m') }}</td>
                <td>{{ $tx->requester->name ?? '-' }}</td>
                <td>{{ $tx->division->name ?? '-' }}</td>
                <td>{{ $tx->category->name ?? '-' }}</td>
                <td>{{ $tx->purpose }}</td>
                <td class="amount">Rp {{ number_format($tx->amount, 0, ',', '.') }}</td>
            </tr>
            @endforeach
            <tr class="total-row">
                <td colspan="7">TOTAL</td>
                <td class="amount">Rp {{ number_format($total_amount, 0, ',', '.') }}</td>
            </tr>
        </tbody>
    </table>

    <div class="footer">
        Dokumen ini digenerate oleh Sistem Petty Cash — {{ now()->format('d/m/Y H:i:s') }}
    </div>
</body>
</html>
