<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Division;

class DivisionController extends Controller
{
    public function index()
    {
        return response()->json(
            Division::where('is_active', true)->orderBy('name')->get()
        );
    }
}
