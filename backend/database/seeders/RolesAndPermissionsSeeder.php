<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Division;
use App\Models\ExpenseCategory;
use App\Models\PettyCashWallet;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        // Create Permissions
        $permissions = [
            'dashboard.analytics',
            'wallet.view',
            'wallet.update',
            'wallet.topup',
            'request.create_draft',
            'request.update_draft',
            'request.submit',
            'request.view_own',
            'request.view_all',
            'request.approve',
            'request.reject',
            'request.pay',
            'voucher.download',
            'report.view',
            'report.export',
            'request.reimburse',
        ];

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        // Create Roles & Assign Permissions
        $admin = Role::findOrCreate('Admin', 'web');
        $admin->givePermissionTo(Permission::all());

        $requester = Role::findOrCreate('Requester', 'web');
        $requester->givePermissionTo([
            'request.create_draft',
            'request.update_draft',
            'request.submit',
            'request.view_own',
            'voucher.download',
            'request.reimburse',
        ]);

        $owner = Role::findOrCreate('Owner', 'web');
        $owner->givePermissionTo([
            'dashboard.analytics',
            'wallet.view',
            'request.view_own',
            'request.view_all',
            'request.approve',
            'request.reject',
            'voucher.download',
            'report.view',
            'report.export',
        ]);

        $accountant = Role::findOrCreate('Accountant', 'web');
        $accountant->givePermissionTo([
            'dashboard.analytics',
            'wallet.view',
            'wallet.topup',
            'request.view_own',
            'request.view_all',
            'request.pay',
            'voucher.download',
            'report.view',
            'report.export',
        ]);

        // Create default divisions
        $divisions = ['IT', 'Finance', 'Marketing', 'Operations', 'HR', 'General Affairs'];
        foreach ($divisions as $division) {
            Division::firstOrCreate(['name' => $division]);
        }

        // Create default expense categories
        $categories = [
            'Alat Tulis Kantor',
            'Transportasi',
            'Konsumsi / Makan',
            'Fotokopi / Print',
            'Pengiriman / Ekspedisi',
            'Perbaikan / Maintenance',
            'Supplies & Material',
            'Lain-lain',
        ];
        foreach ($categories as $category) {
            ExpenseCategory::firstOrCreate(['name' => $category]);
        }

        // Create default wallet (single wallet)
        PettyCashWallet::firstOrCreate(
        ['id' => 1],
        [
            'balance' => 10000000, // Rp 10.000.000
            'initial_amount' => 10000000,
            'threshold_warning_percent' => 30,
            'threshold_critical_percent' => 20,
        ]
        );

        // Create demo users
        $adminUser = User::firstOrCreate(
        ['email' => 'admin@ufuk.co.id'],
        ['name' => 'Admin Ufuk', 'password' => bcrypt('password123')]
        );
        $adminUser->assignRole('Admin');

        $requesterUser = User::firstOrCreate(
        ['email' => 'requester@ufuk.co.id'],
        ['name' => 'Budi Requester', 'password' => bcrypt('password123')]
        );
        $requesterUser->assignRole('Requester');

        $ownerUser = User::firstOrCreate(
        ['email' => 'owner@ufuk.co.id'],
        ['name' => 'Pak Direktur', 'password' => bcrypt('password123')]
        );
        $ownerUser->assignRole('Owner');

        $accountantUser = User::firstOrCreate(
        ['email' => 'finance@ufuk.co.id'],
        ['name' => 'Siti Finance', 'password' => bcrypt('password123')]
        );
        $accountantUser->assignRole('Accountant');
    }
}
