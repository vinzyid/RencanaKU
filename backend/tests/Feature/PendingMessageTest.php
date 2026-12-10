<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use App\Services\Ai\PrdGenerator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery;
use Tests\TestCase;

/**
 * Pesan user baru masuk thread setelah AI selesai. Selama diproses (atau bila
 * gagal) pesan disimpan di projects.pending_message agar bubble-nya tidak
 * hilang dari chat dan bisa dikirim ulang.
 */
class PendingMessageTest extends TestCase
{
    use RefreshDatabase;

    private function fakeGenerator(bool $fail = false): void
    {
        $generator = Mockery::mock(PrdGenerator::class);
        $generator->shouldReceive('setContext')->andReturnSelf();
        $generator->shouldReceive('provider')->andReturn('mock');
        $generate = $generator->shouldReceive('generate');
        $fail
            ? $generate->andThrow(new \RuntimeException('AI mati'))
            : $generate->andReturn(['title' => 'Kasir', 'background' => 'Kasir warung.']);
        $generator->shouldReceive('detectAmbiguities')->andReturn([]);
        $generator->shouldReceive('detectContradictions')->andReturn([]);
        $this->app->instance(PrdGenerator::class, $generator);
    }

    public function test_pending_message_is_cleared_after_successful_processing(): void
    {
        $this->fakeGenerator();
        $user = User::factory()->create();
        $project = $user->projects()->create(['title' => 'Proyek Baru']);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/projects/{$project->id}/messages", ['content' => 'Aplikasi kasir warung kopi'])
            ->assertStatus(202)
            ->assertJsonPath('pending_message', 'Aplikasi kasir warung kopi');

        $this->assertNull($project->fresh()->pending_message);
        $this->getJson("/api/projects/{$project->id}")
            ->assertJsonPath('pending_message', null)
            ->assertJsonPath('messages.0.content', 'Aplikasi kasir warung kopi');
    }

    public function test_pending_message_is_kept_when_processing_fails(): void
    {
        $this->fakeGenerator(fail: true);
        $user = User::factory()->create();
        $project = $user->projects()->create(['title' => 'Proyek Baru']);

        try {
            $this->actingAs($user, 'sanctum')
                ->postJson("/api/projects/{$project->id}/messages", ['content' => 'Aplikasi kasir warung kopi']);
        } catch (\Throwable) {
            // Queue sync meneruskan exception job; yang diuji adalah state proyek.
        }

        $this->actingAs($user, 'sanctum')
            ->getJson("/api/projects/{$project->id}")
            ->assertJsonPath('prd_status', 'idle')
            ->assertJsonPath('pending_message', 'Aplikasi kasir warung kopi')
            ->assertJsonPath('messages', []);

        $this->assertNotNull($project->fresh()->prd_error);
    }
}
