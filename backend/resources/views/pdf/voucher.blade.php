<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Voucher {{ $request->pc_no }}</title>
    <style>
        body { font-family: serif; font-size: 12px; color: #333; margin: 30px; }
        .header { text-align: center; margin-bottom: 20px; border-bottom: 3px solid #1a365d; padding-bottom: 10px; }
        .header h1 { color: #1a365d; margin: 0; font-size: 18px; }
        .header p { margin: 2px 0; font-size: 10px; color: #666; }
        .voucher-title { text-align: center; background: #1a365d; color: white; padding: 8px; margin: 15px 0; font-size: 14px; font-weight: bold; }
        .info-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
        .info-table td { padding: 5px 10px; vertical-align: top; }
        .info-table .label { font-weight: bold; width: 140px; white-space: nowrap; }
        .amount { font-size: 16px; font-weight: bold; color: #c53030; }
        .signatures { width: 100%; margin-top: 30px; }
        .signatures td { width: 50%; text-align: center; padding: 10px; vertical-align: top; }
        .sig-box { border: 1px dashed #ccc; padding: 10px; min-height: 80px; }
        .sig-box img { max-width: 150px; max-height: 60px; }
        .sig-label { font-weight: bold; margin-bottom: 5px; }
        .payment-info { background: #f7fafc; padding: 10px; border: 1px solid #e2e8f0; margin-top: 15px; }
        .payment-info h3 { margin: 0 0 8px 0; color: #1a365d; }
        .footer { text-align: center; margin-top: 20px; font-size: 9px; color: #999; border-top: 1px solid #eee; padding-top: 5px; }
        .status-badge { display: inline-block; padding: 3px 10px; border-radius: 3px; font-size: 11px; font-weight: bold; }
        .status-approved { background: #c6f6d5; color: #276749; }
        .status-paid { background: #bee3f8; color: #2b6cb0; }
    </style>
</head>
<body>
    <div class="header">
        <h1>PT. UFUK HIJAU ENERGI</h1>
        <p>Voucher Kas Kecil / Petty Cash Voucher</p>
    </div>

    <div class="voucher-title">
        VOUCHER {{ $request->pc_no }}
        <span class="status-badge @if($request->status === 'paid') status-paid @else status-approved @endif">
            {{ strtoupper($request->status) }}
        </span>
    </div>

    <table class="info-table">
        <tr>
            <td class="label">No. Voucher</td>
            <td>: {{ $request->pc_no }}</td>
            <td class="label">Tanggal</td>
            <td>: {{ $request->date->format('d/m/Y') }}</td>
        </tr>
        <tr>
            <td class="label">Requester</td>
            <td>: {{ $request->requester->name ?? '-' }}</td>
            <td class="label">Divisi</td>
            <td>: {{ $request->division->name ?? '-' }}</td>
        </tr>
        <tr>
            <td class="label">Kategori</td>
            <td>: {{ $request->category->name ?? '-' }}</td>
            <td class="label">Bank</td>
            <td>: {{ $request->bank_name }} / {{ $request->bank_account_no }}</td>
        </tr>
        <tr>
            <td class="label">Keperluan</td>
            <td colspan="3">: {{ $request->purpose }}</td>
        </tr>
        <tr>
            <td class="label">Nominal</td>
            <td colspan="3" class="amount">: Rp {{ number_format($request->amount, 0, ',', '.') }}</td>
        </tr>
    </table>

    <table class="signatures">
        <tr>
            <td>
                <div class="sig-box">
                    <div class="sig-label">Requester</div>
                    @if(!empty($requester_signature_url))
                        <img src="{{ $requester_signature_url }}" alt="Requester Signature">
                    @else
                        <p style="color: #999;">(tidak tersedia)</p>
                    @endif
                    <div>{{ $request->requester->name ?? '-' }}</div>
                    <div style="font-size: 10px; color: #666;">{{ $request->submitted_at?->format('d/m/Y H:i') }}</div>
                </div>
            </td>
            <td>
                <div class="sig-box">
                    <div class="sig-label">Owner / Approver</div>
                    @if(!empty($owner_signature_url))
                        <img src="{{ $owner_signature_url }}" alt="Owner Signature">
                    @else
                        <p style="color: #999;">(tidak tersedia)</p>
                    @endif
                    <div>{{ $request->approver->name ?? '-' }}</div>
                    <div style="font-size: 10px; color: #666;">{{ $request->approved_at?->format('d/m/Y H:i') }}</div>
                </div>
            </td>
        </tr>
    </table>

    @if($request->status === 'paid')
    <div class="payment-info">
        <h3>Informasi Pembayaran</h3>
        <table class="info-table">
            <tr>
                <td class="label">Dibayar Oleh</td>
                <td>: {{ $request->payer->name ?? '-' }}</td>
                <td class="label">Tanggal Bayar</td>
                <td>: {{ $request->paid_at?->format('d/m/Y H:i') }}</td>
            </tr>
            <tr>
                <td class="label">Metode</td>
                <td>: {{ $request->payment_method ?? '-' }}</td>
                <td class="label">Referensi</td>
                <td>: {{ $request->payment_reference ?? '-' }}</td>
            </tr>
        </table>
    </div>
    @endif

    <div class="footer">
        Dokumen ini digenerate secara otomatis oleh Sistem Petty Cash - PT. UFUK HIJAU ENERGI<br>
        Generated at: {{ now()->format('d/m/Y H:i:s') }}
    </div>
</body>
</html>
