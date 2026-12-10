<?php

namespace Tests\Unit;

use App\Services\Ai\AiGateway;
use App\Services\Ai\LocalPrdEngine;
use App\Services\Ai\PrdGenerator;
use Mockery;
use Tests\TestCase;

/**
 * Pertanyaan klarifikasi menggali kemauan pengguna dari tiga sisi:
 * alur penggunaan, tampilan & desain, dan teknis.
 */
class ClarificationAspectsTest extends TestCase
{
    private function generatorReturning(array $response): PrdGenerator
    {
        $gateway = Mockery::mock(AiGateway::class);
        $gateway->shouldReceive('withContext')->andReturnSelf();
        $gateway->shouldReceive('chat')->andReturn($response);

        return new PrdGenerator($gateway);
    }

    public function test_local_engine_covers_all_three_aspects_in_order(): void
    {
        $questions = (new LocalPrdEngine())->detectAmbiguities('[PROMPT:aplikasi pencatat keuangan pribadi]');

        $this->assertCount(6, $questions);
        $this->assertSame(
            ['alur', 'alur', 'tampilan', 'tampilan', 'teknis', 'teknis'],
            array_column($questions, 'aspect')
        );
        foreach ($questions as $q) {
            $this->assertNotEmpty($q['options'], "Pertanyaan '{$q['question']}' harus punya pilihan jawaban.");
        }
    }

    public function test_local_engine_prefers_keyword_questions_within_an_aspect(): void
    {
        $questions = (new LocalPrdEngine())->detectAmbiguities('[PROMPT:aplikasi kasir dengan dashboard laporan dan login]');
        $keys = array_column($questions, 'key');

        $this->assertContains('report', $keys);
        $this->assertContains('roles', $keys);
        $this->assertSame(1, count(array_keys($keys, 'roles')), 'Pertanyaan login tidak boleh muncul dua kali.');
    }

    public function test_generator_balances_and_orders_questions_by_aspect(): void
    {
        $generator = $this->generatorReturning(['ambiguities' => [
            ['aspect' => 'Teknis', 'question' => 'Pakai teknologi apa?', 'options' => ['Bebas', 'Laravel']],
            ['aspect' => 'tampilan', 'question' => 'Dibuka lewat HP atau laptop?', 'options' => ['HP', 'Laptop']],
            ['aspect' => 'alur', 'question' => 'Data masuk lewat cara apa?', 'options' => ['Manual', 'Impor']],
            ['aspect' => 'alur', 'question' => 'Siapa pemakai sehari-hari?', 'options' => ['Saya', 'Tim']],
            ['aspect' => 'alur', 'question' => 'Pertanyaan alur ketiga?', 'options' => ['A', 'B']],
            ['aspect' => 'Tampilan & Desain', 'question' => 'Gaya tampilan?', 'options' => ['Simpel', 'Ceria', 'Simpel']],
        ]]);

        $questions = $generator->detectAmbiguities(['title' => 'Kasir']);

        $this->assertSame(
            ['alur', 'alur', 'tampilan', 'tampilan', 'teknis'],
            array_column($questions, 'aspect'),
            'Maksimal 2 per sisi dan urut alur → tampilan → teknis.'
        );
        $this->assertNotContains('Pertanyaan alur ketiga?', array_column($questions, 'question'));
        $this->assertSame(['Simpel', 'Ceria'], $questions[3]['options'], 'Pilihan ganda dibuang.');
    }

    public function test_generator_keeps_new_prd_sections(): void
    {
        $generator = $this->generatorReturning([
            'title' => 'Kasir',
            'user_flows' => ['Catat penjualan: buka → isi → simpan'],
            'ui_design' => ['Halaman utama menampilkan omzet hari ini'],
            'technical_requirements' => ['Web, Laravel + React'],
        ]);

        $prd = $generator->generate('aplikasi kasir');

        $this->assertSame(['Catat penjualan: buka → isi → simpan'], $prd['user_flows']);
        $this->assertSame(['Halaman utama menampilkan omzet hari ini'], $prd['ui_design']);
        $this->assertSame(['Web, Laravel + React'], $prd['technical_requirements']);
    }
}
