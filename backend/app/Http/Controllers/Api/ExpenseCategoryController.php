<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExpenseCategory;

class ExpenseCategoryController extends Controller
{
    public function index()
    {
        return response()->json(
            ExpenseCategory::where('is_active', true)->orderBy('name')->get()
        );
    }
}
