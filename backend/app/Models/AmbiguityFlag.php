<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AmbiguityFlag extends Model
{
    /** Sisi pertanyaan klarifikasi beserta labelnya, dalam urutan ditanyakan. */
    public const ASPECTS = [
        'alur' => 'Alur Penggunaan',
        'tampilan' => 'Tampilan & Desain',
        'teknis' => 'Teknis',
    ];

    protected $fillable = ['prd_version_id', 'code', 'aspect', 'question', 'options', 'is_resolved', 'resolution_answer'];

    protected $casts = [
        'options' => 'array',
        'is_resolved' => 'boolean',
    ];

    public function prdVersion(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(PrdVersion::class);
    }
}