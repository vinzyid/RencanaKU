<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiModelSelectionTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'rencanaku.models' => ['model-a', 'model-b'],
            'rencanaku.providers' => [[
                'name' => 'griphub', 'driver' => 'openai', 'endpoint' => 'https://ai.test/chat',
                'key' => 'k', 'model' => 'model-a', 'selectable' => true,
            ]],
        ]);
        $this->user = User::factory()->create();
        $this->project = Project::create(['user_id' => $this->user->id, 'title' => 'Proyek Baru']);
    }

    private function send(?string $model)
    {
        return $this->actingAs($this->user, 'sanctum')->postJson(
            "/api/projects/{$this->project->id}/messages",
            ['content' => 'Aplikasi kasir warung.', 'model' => $model]
        );
    }

    private function fakeAi(array $failing = []): void
    {
        Http::fake(fn ($request) => in_array($request['model'], $failing, true)
            ? Http::response([], 404)
            : Http::response(['choices' => [['message' => ['content' => json_encode([
                'title' => 'Kasir', 'background' => 'Warung', 'functional_requirements' => ['Input transaksi'],
                'ambiguities' => [], 'contradictions' => [],
            ])]]]]));
    }

    public function test_lists_models(): void
    {
        $this->getJson('/api/ai-models')->assertUnauthorized();
        $this->actingAs($this->user, 'sanctum')->getJson('/api/ai-models')
            ->assertOk()->assertExactJson(['models' => ['model-a', 'model-b'], 'default' => 'model-a']);
    }

    public function test_uses_selected_model_for_every_call(): void
    {
        $this->fakeAi();
        $this->send('model-b')->assertStatus(202);

        Http::assertSentCount(3);
        Http::assertNotSent(fn ($request) => $request['model'] !== 'model-b');
        $this->assertSame('griphub (model-b)', $this->project->prdVersions()->first()->ai_provider);
    }

    public function test_without_model_uses_default(): void
    {
        $this->fakeAi();
        $this->send(null)->assertStatus(202);
        Http::assertNotSent(fn ($request) => $request['model'] !== 'model-a');
    }

    public function test_rejects_unlisted_model(): void
    {
        Http::fake();
        $this->send('model-mahal')->assertStatus(422);
        Http::assertNothingSent();
    }

    public function test_falls_back_to_default_and_tells_user(): void
    {
        $this->fakeAi(['model-b']);
        $this->send('model-b')->assertStatus(202);

        $this->assertSame('griphub (model-a)', $this->project->prdVersions()->first()->ai_provider);
        $this->assertStringContainsString('model model-b sedang tidak tersedia',
            $this->project->messages()->where('sender', '!=', 'user')->pluck('content')->implode("\n"));
    }

    public function test_invalid_json_is_retried_once(): void
    {
        $valid = ['choices' => [['message' => ['content' => json_encode([
            'title' => 'Kasir', 'background' => 'Warung', 'functional_requirements' => ['Input transaksi'],
        ])]]]];
        Http::fakeSequence()
            ->push(['choices' => [['message' => ['content' => '{"title":#"Kasir"}']]]])
            ->whenEmpty(Http::response($valid));

        $this->send('model-b')->assertStatus(202);

        Http::assertSentCount(4);
        Http::assertNotSent(fn ($request) => $request['model'] !== 'model-b');
        $this->assertSame('griphub (model-b)', $this->project->prdVersions()->first()->ai_provider);
    }

    public function test_http_error_is_not_retried(): void
    {
        Http::fake(['*' => Http::response([], 503)]);

        $this->send('model-a')->assertStatus(202);

        Http::assertSentCount(3);
    }
}
