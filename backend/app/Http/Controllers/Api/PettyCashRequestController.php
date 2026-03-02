<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PettyCashRequest;
use App\Models\PettyCashWallet;
use App\Models\PettyCashLedger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Barryvdh\DomPDF\Facade\Pdf;

class PettyCashRequestController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $query = PettyCashRequest::with(['requester:id,name', 'division:id,name', 'category:id,name']);

        // Requester can only see own requests
        if ($user->hasRole('Requester') && !$user->hasAnyRole(['Admin', 'Owner', 'Accountant'])) {
            $query->where('requester_id', $user->id);
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by type
        if ($request->has('type')) {
            $query->where('type', $request->type);
        }

        // Filter by date range
        if ($request->has('from')) {
            $query->where('date', '>=', $request->from);
        }
        if ($request->has('to')) {
            $query->where('date', '<=', $request->to);
        }

        // Search
        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('pc_no', 'LIKE', "%{$search}%")
                    ->orWhere('purpose', 'LIKE', "%{$search}%");
            });
        }

        $requests = $query->orderByDesc('created_at')
            ->paginate($request->get('per_page', 15));

        return response()->json($requests);
    }

    public function store(Request $request)
    {
        $type = $request->input('type', 'request');

        $rules = [
            'type' => 'nullable|in:request,reimbursement',
            'date' => 'required|date',
            'division_id' => 'required|exists:divisions,id',
            'category_id' => 'required|exists:expense_categories,id',
            'purpose' => 'required|string|max:500',
            'amount' => 'required|integer|min:1',
            'bank_name' => 'nullable|string|min:2|max:100',
            'bank_account_no' => 'nullable|string|regex:/^[0-9]+$/|min:6|max:30',
        ];

        // Reimbursement requires receipt upload
        if ($type === 'reimbursement') {
            $rules['receipt_proofs'] = 'required|array|min:1|max:5';
            $rules['receipt_proofs.*'] = 'file|mimes:jpg,jpeg,png,pdf|max:5120';
            $rules['reimbursement_notes'] = 'required|string|max:1000';
        }

        $request->validate($rules);

        $pcNo = $type === 'reimbursement' ?PettyCashRequest::generateRbNo() : PettyCashRequest::generatePcNo();

        $pcRequest = PettyCashRequest::create([
            'pc_no' => $pcNo,
            'type' => $type,
            'date' => $request->date,
            'requester_id' => auth()->id(),
            'division_id' => $request->division_id,
            'category_id' => $request->category_id,
            'purpose' => $request->purpose,
            'amount' => $request->amount,
            'bank_name' => $request->bank_name,
            'bank_account_no' => $request->bank_account_no,
            'reimbursement_notes' => $request->reimbursement_notes,
            'status' => 'draft',
        ]);

        // Save receipt proofs for reimbursement
        if ($type === 'reimbursement' && $request->hasFile('receipt_proofs')) {
            foreach ($request->file('receipt_proofs') as $file) {
                $pcRequest->addMedia($file)->toMediaCollection('reimbursement_proof');
            }
        }

        activity('petty_cash')
            ->performedOn($pcRequest)
            ->causedBy(auth()->user())
            ->withProperties(['action' => $type . '_created'])
            ->log(ucfirst($type) . ' created as draft');

        return response()->json([
            'message' => 'Draft berhasil dibuat.',
            'request' => $pcRequest->load(['requester:id,name', 'division:id,name', 'category:id,name']),
        ], 201);
    }

    public function show(PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('view', $pettyCashRequest);

        $pettyCashRequest->load([
            'requester:id,name,email',
            'division:id,name',
            'category:id,name',
            'approver:id,name',
            'rejector:id,name',
            'payer:id,name',
        ]);

        // Convert media files to base64 data URIs for cross-origin display
        $data = $pettyCashRequest->toArray();
        $data['requester_signature_url'] = $this->mediaToBase64($pettyCashRequest, 'requester_signature');
        $data['owner_signature_url'] = $this->mediaToBase64($pettyCashRequest, 'owner_signature');
        $data['payment_proof_url'] = $this->mediaToBase64($pettyCashRequest, 'payment_proof');
        $data['has_voucher_pdf'] = in_array($pettyCashRequest->status, ['approved', 'paid', 'reimbursed']);

        // Reimbursement proof (multiple files)
        $data['reimbursement_proofs'] = $pettyCashRequest->getMedia('reimbursement_proof')->map(function ($media) {
            $path = $media->getPath();
            if (!file_exists($path))
                return null;
            $mime = $media->mime_type;
            $b64 = base64_encode(file_get_contents($path));
            return [
            'id' => $media->id,
            'name' => $media->file_name,
            'url' => "data:{$mime};base64,{$b64}",
            ];
        })->filter()->values();

        return response()->json($data);
    }

    public function update(Request $request, PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('update', $pettyCashRequest);

        $rules = [
            'date' => 'sometimes|date',
            'division_id' => 'sometimes|exists:divisions,id',
            'category_id' => 'sometimes|exists:expense_categories,id',
            'purpose' => 'sometimes|string|max:500',
            'amount' => 'sometimes|integer|min:1',
            'bank_name' => 'nullable|string|min:2|max:100',
            'bank_account_no' => 'nullable|string|regex:/^[0-9]+$/|min:6|max:30',
        ];

        if ($pettyCashRequest->type === 'reimbursement') {
            $rules['reimbursement_notes'] = 'sometimes|string|max:1000';
            $rules['receipt_proofs'] = 'sometimes|array|min:1|max:5';
            $rules['receipt_proofs.*'] = 'file|mimes:jpg,jpeg,png,pdf|max:5120';
        }

        $request->validate($rules);

        $fields = ['date', 'division_id', 'category_id', 'purpose', 'amount', 'bank_name', 'bank_account_no'];
        if ($pettyCashRequest->type === 'reimbursement') {
            $fields[] = 'reimbursement_notes';
        }

        $pettyCashRequest->update($request->only($fields));

        // Update receipt proofs if new files uploaded
        if ($pettyCashRequest->type === 'reimbursement' && $request->hasFile('receipt_proofs')) {
            $pettyCashRequest->clearMediaCollection('reimbursement_proof');
            foreach ($request->file('receipt_proofs') as $file) {
                $pettyCashRequest->addMedia($file)->toMediaCollection('reimbursement_proof');
            }
        }

        return response()->json([
            'message' => 'Draft berhasil diperbarui.',
            'request' => $pettyCashRequest->fresh()->load(['requester:id,name', 'division:id,name', 'category:id,name']),
        ]);
    }

    public function destroy(PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('update', $pettyCashRequest);

        if ($pettyCashRequest->status !== 'draft') {
            return response()->json(['message' => 'Hanya draft yang dapat dihapus.'], 422);
        }

        $pettyCashRequest->clearMediaCollection('reimbursement_proof');
        $pettyCashRequest->clearMediaCollection('requester_signature');
        $pettyCashRequest->delete();

        return response()->json(['message' => 'Draft berhasil dihapus.']);
    }

    public function submit(Request $request, PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('submit', $pettyCashRequest);

        // Validate required fields for submit
        $errors = [];
        if ($pettyCashRequest->amount <= 0)
            $errors[] = 'Amount harus lebih dari 0.';
        if (!$pettyCashRequest->division_id)
            $errors[] = 'Divisi harus diisi.';
        if (!$pettyCashRequest->category_id)
            $errors[] = 'Kategori harus diisi.';
        if (!$pettyCashRequest->purpose)
            $errors[] = 'Keperluan harus diisi.';
        if (!$pettyCashRequest->bank_name)
            $errors[] = 'Nama bank harus diisi.';
        if (!$pettyCashRequest->bank_account_no)
            $errors[] = 'No rekening harus diisi.';

        // Validate requester signature
        $request->validate([
            'requester_signature' => 'required|string', // base64 image
        ]);

        if (!empty($errors)) {
            return response()->json(['message' => 'Validasi gagal.', 'errors' => $errors], 422);
        }

        // Save requester signature (base64 to file)
        $signatureData = $request->requester_signature;
        $signatureFile = $this->saveBase64Image($signatureData, 'requester_sig_' . $pettyCashRequest->id);
        if ($signatureFile) {
            $pettyCashRequest->addMedia($signatureFile)->toMediaCollection('requester_signature');
        }

        $pettyCashRequest->update([
            'status' => 'submitted',
            'submitted_at' => now(),
        ]);

        activity('petty_cash')
            ->performedOn($pettyCashRequest)
            ->causedBy(auth()->user())
            ->withProperties(['action' => 'request_submitted'])
            ->log('Request submitted');

        return response()->json([
            'message' => 'Request berhasil disubmit.',
            'request' => $pettyCashRequest->fresh(),
        ]);
    }

    public function approve(Request $request, PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('approve', $pettyCashRequest);

        $request->validate([
            'owner_signature' => 'required|string', // base64 image
        ]);

        // Save owner signature
        $signatureFile = $this->saveBase64Image($request->owner_signature, 'owner_sig_' . $pettyCashRequest->id);
        if ($signatureFile) {
            $pettyCashRequest->addMedia($signatureFile)->toMediaCollection('owner_signature');
        }

        $pettyCashRequest->update([
            'status' => 'approved',
            'approved_at' => now(),
            'approved_by' => auth()->id(),
        ]);


        activity('petty_cash')
            ->performedOn($pettyCashRequest)
            ->causedBy(auth()->user())
            ->withProperties(['action' => 'request_approved'])
            ->log('Request approved');

        return response()->json([
            'message' => 'Request berhasil di-approve.',
            'request' => $pettyCashRequest->fresh(),
        ]);
    }

    public function reject(Request $request, PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('reject', $pettyCashRequest);

        $request->validate([
            'rejection_reason' => 'required|string|max:500',
        ]);

        $pettyCashRequest->update([
            'status' => 'rejected',
            'rejected_at' => now(),
            'rejected_by' => auth()->id(),
            'rejection_reason' => $request->rejection_reason,
        ]);

        activity('petty_cash')
            ->performedOn($pettyCashRequest)
            ->causedBy(auth()->user())
            ->withProperties(['action' => 'request_rejected', 'reason' => $request->rejection_reason])
            ->log('Request rejected');

        return response()->json([
            'message' => 'Request berhasil di-reject.',
            'request' => $pettyCashRequest->fresh(),
        ]);
    }

    public function pay(Request $request, PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('pay', $pettyCashRequest);

        $request->validate([
            'payment_proof' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120',
            'payment_method' => 'nullable|string|max:50',
            'payment_reference' => 'nullable|string|max:100',
        ]);

        $result = DB::transaction(function () use ($request, $pettyCashRequest) {
            $wallet = PettyCashWallet::lockForUpdate()->findOrFail(1);

            if ($wallet->balance < $pettyCashRequest->amount) {
                throw new \Exception('Saldo kas kecil tidak mencukupi.');
            }

            $wallet->balance -= $pettyCashRequest->amount;
            $wallet->save();

            $ledger = PettyCashLedger::create([
                'wallet_id' => $wallet->id,
                'direction' => 'OUT',
                'amount' => $pettyCashRequest->amount,
                'balance_after' => $wallet->balance,
                'reference_type' => 'REQUEST_PAY',
                'reference_id' => $pettyCashRequest->id,
                'created_by' => auth()->id(),
                'notes' => 'Payment for ' . $pettyCashRequest->pc_no,
            ]);

            // Save payment proof
            $pettyCashRequest->addMedia($request->file('payment_proof'))
                ->toMediaCollection('payment_proof');

            $pettyCashRequest->update([
                'status' => 'paid',
                'paid_at' => now(),
                'paid_by' => auth()->id(),
                'payment_method' => $request->payment_method,
                'payment_reference' => $request->payment_reference,
            ]);

            return ['wallet' => $wallet, 'ledger' => $ledger];
        });

        activity('petty_cash')
            ->performedOn($pettyCashRequest)
            ->causedBy(auth()->user())
            ->withProperties([
            'action' => 'request_paid',
            'amount' => $pettyCashRequest->amount,
            'balance_after' => $result['wallet']->balance,
        ])
            ->log('Request paid');

        return response()->json([
            'message' => 'Pembayaran berhasil.',
            'request' => $pettyCashRequest->fresh(),
            'wallet' => $result['wallet'],
        ]);
    }

    public function voucher(PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('downloadVoucher', $pettyCashRequest);

        if (!in_array($pettyCashRequest->status, ['approved', 'paid', 'reimbursed'])) {
            return response()->json(['message' => 'Voucher belum tersedia.'], 404);
        }

        $pettyCashRequest->load(['requester:id,name', 'division:id,name', 'category:id,name', 'approver:id,name', 'payer:id,name']);

        // Use base64 data URIs for signatures so DomPDF can embed them
        $pdf = Pdf::loadView('pdf.voucher', [
            'request' => $pettyCashRequest,
            'requester_signature_url' => $this->mediaToBase64($pettyCashRequest, 'requester_signature'),
            'owner_signature_url' => $this->mediaToBase64($pettyCashRequest, 'owner_signature'),
        ]);

        return $pdf->download('voucher_' . $pettyCashRequest->pc_no . '.pdf');
    }

    public function reimburse(Request $request, PettyCashRequest $pettyCashRequest)
    {
        Gate::authorize('reimburse', $pettyCashRequest);

        $request->validate([
            'reimbursement_notes' => 'required|string|max:1000',
            'reimbursement_proofs' => 'required|array|min:1|max:5',
            'reimbursement_proofs.*' => 'file|mimes:jpg,jpeg,png,pdf|max:5120',
        ]);

        // Save proof files (multiple)
        foreach ($request->file('reimbursement_proofs') as $file) {
            $pettyCashRequest->addMedia($file)->toMediaCollection('reimbursement_proof');
        }

        $pettyCashRequest->update([
            'status' => 'reimbursed',
            'reimbursement_notes' => $request->reimbursement_notes,
            'reimbursed_at' => now(),
        ]);

        activity('petty_cash')
            ->performedOn($pettyCashRequest)
            ->causedBy(auth()->user())
            ->withProperties(['action' => 'request_reimbursed'])
            ->log('Reimbursement submitted');

        return response()->json([
            'message' => 'Reimbursement berhasil disubmit.',
            'request' => $pettyCashRequest->fresh(),
        ]);
    }

    // --- Helpers ---

    private function saveBase64Image(string $base64, string $filename): ?string
    {
        if (strpos($base64, 'data:image') === false) {
            return null;
        }

        $imageData = explode(',', $base64);
        $decoded = base64_decode($imageData[1] ?? '');

        if (!$decoded) {
            return null;
        }

        $path = storage_path('app/temp/' . $filename . '.png');
        if (!is_dir(dirname($path))) {
            mkdir(dirname($path), 0755, true);
        }

        file_put_contents($path, $decoded);

        return $path;
    }

    /**
     * Convert a media item to a base64 data URI for cross-origin display and PDF embedding.
     */
    private function mediaToBase64(PettyCashRequest $request, string $collection): ?string
    {
        $media = $request->getFirstMedia($collection);
        if (!$media) {
            return null;
        }

        $path = $media->getPath();
        if (!file_exists($path)) {
            return null;
        }

        $mime = $media->mime_type;
        $data = base64_encode(file_get_contents($path));
        return "data:{$mime};base64,{$data}";
    }
}
