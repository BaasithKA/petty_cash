<?php

namespace App\Policies;

use App\Models\PettyCashRequest;
use App\Models\User;

class PettyCashRequestPolicy
{
    /**
     * Requester can only view their own requests.
     * Owner, Accountant, Admin can view all.
     */
    public function view(User $user, PettyCashRequest $request): bool
    {
        if ($user->hasAnyRole(['Admin', 'Owner', 'Accountant'])) {
            return true;
        }

        return $user->id === $request->requester_id;
    }

    public function update(User $user, PettyCashRequest $request): bool
    {
        // Only requester can update their own draft
        return $user->id === $request->requester_id && $request->status === 'draft';
    }

    public function submit(User $user, PettyCashRequest $request): bool
    {
        return $user->id === $request->requester_id && $request->status === 'draft';
    }

    public function approve(User $user, PettyCashRequest $request): bool
    {
        // No self-approval: owner cannot approve own request
        if ($user->id === $request->requester_id) {
            return false;
        }

        return $user->hasAnyRole(['Owner', 'Admin']) && $request->status === 'submitted';
    }

    public function reject(User $user, PettyCashRequest $request): bool
    {
        if ($user->id === $request->requester_id) {
            return false;
        }

        return $user->hasAnyRole(['Owner', 'Admin']) && $request->status === 'submitted';
    }

    public function pay(User $user, PettyCashRequest $request): bool
    {
        return $user->hasAnyRole(['Accountant', 'Admin']) && $request->status === 'approved';
    }

    public function downloadVoucher(User $user, PettyCashRequest $request): bool
    {
        if ($user->hasAnyRole(['Admin', 'Owner', 'Accountant'])) {
            return true;
        }

        return $user->id === $request->requester_id;
    }

    public function reimburse(User $user, PettyCashRequest $request): bool
    {
        // Only the requester can submit reimbursement proof, and only when paid
        return $user->id === $request->requester_id && $request->status === 'paid';
    }
}
