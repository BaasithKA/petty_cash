<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\Activitylog\Traits\LogsActivity;
use Spatie\Activitylog\LogOptions;

class PettyCashRequest extends Model implements HasMedia
{
    use InteractsWithMedia, LogsActivity;

    protected $fillable = [
        'pc_no',
        'type',
        'date',
        'requester_id',
        'division_id',
        'category_id',
        'purpose',
        'amount',
        'bank_name',
        'bank_account_no',
        'status',
        'submitted_at',
        'approved_at',
        'rejected_at',
        'paid_at',
        'approved_by',
        'rejected_by',
        'paid_by',
        'rejection_reason',
        'payment_method',
        'payment_reference',
        'reimbursement_notes',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'amount' => 'integer',
            'submitted_at' => 'datetime',
            'approved_at' => 'datetime',
            'rejected_at' => 'datetime',
            'paid_at' => 'datetime',
            'reimbursed_at' => 'datetime',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['status', 'amount', 'purpose'])
            ->logOnlyDirty()
            ->useLogName('petty_cash');
    }

    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('requester_signature')->singleFile();
        $this->addMediaCollection('owner_signature')->singleFile();
        $this->addMediaCollection('payment_proof')->singleFile();
        $this->addMediaCollection('voucher_pdf')->singleFile();
        $this->addMediaCollection('reimbursement_proof');
    }

    // Relationships
    public function requester()
    {
        return $this->belongsTo(User::class , 'requester_id');
    }

    public function division()
    {
        return $this->belongsTo(Division::class);
    }

    public function category()
    {
        return $this->belongsTo(ExpenseCategory::class , 'category_id');
    }

    public function approver()
    {
        return $this->belongsTo(User::class , 'approved_by');
    }

    public function rejector()
    {
        return $this->belongsTo(User::class , 'rejected_by');
    }

    public function payer()
    {
        return $this->belongsTo(User::class , 'paid_by');
    }

    /**
     * Generate unique PC number: PC-YYYYMM-0001
     */
    public static function generatePcNo(): string
    {
        $prefix = 'PC-' . date('Ym') . '-';

        $lastRequest = self::where('pc_no', 'LIKE', $prefix . '%')
            ->orderByDesc('pc_no')
            ->first();

        if ($lastRequest) {
            $lastNumber = (int)substr($lastRequest->pc_no, -4);
            $nextNumber = $lastNumber + 1;
        }
        else {
            $nextNumber = 1;
        }

        return $prefix . str_pad($nextNumber, 4, '0', STR_PAD_LEFT);
    }

    /**
     * Generate unique RB number: RB-YYYYMM-0001
     */
    public static function generateRbNo(): string
    {
        $prefix = 'RB-' . date('Ym') . '-';

        $lastRequest = self::where('pc_no', 'LIKE', $prefix . '%')
            ->orderByDesc('pc_no')
            ->first();

        if ($lastRequest) {
            $lastNumber = (int)substr($lastRequest->pc_no, -4);
            $nextNumber = $lastNumber + 1;
        }
        else {
            $nextNumber = 1;
        }

        return $prefix . str_pad($nextNumber, 4, '0', STR_PAD_LEFT);
    }
}
