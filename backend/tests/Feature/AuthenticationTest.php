<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Tests\RefreshInMemoryDatabase;

uses(RefreshInMemoryDatabase::class);

beforeEach(function () {
    $this->account = [
        'first_name' => ' Eva ',
        'last_name' => ' Nová ',
        'email' => ' EVA@EXAMPLE.TEST ',
        'password' => ' 1234 ',
    ];
});

it('registers, normalizes and signs in without exposing secrets', function () {
    $this->getJson('/api/session')->assertExactJson(['user' => null])->assertCookie('XSRF-TOKEN');
    $response = $this->postJson('/api/register', $this->account)->assertCreated();
    $user = User::sole();
    $this->assertAuthenticatedAs($user);
    expect(Hash::check(' 1234 ', $user->password))->toBeTrue()
        ->and($user->email_verified_at)->toBeNull();

    $payload = ['user' => ['id' => $user->id, 'email' => 'eva@example.test', 'first_name' => 'Eva', 'last_name' => 'Nová']];
    $response->assertExactJson($payload);
    $this->getJson('/api/session')->assertExactJson($payload);
    $this->getJson('/api/todos')->assertExactJson(['todos' => []]);
    $this->postJson('/api/register', $this->account)->assertConflict();
    $this->postJson('/api/login', $this->account)->assertConflict();
});

it('validates required fields on the server', function () {
    $this->postJson('/api/register')->assertJsonValidationErrors(array_keys($this->account));
    $this->postJson('/api/login')->assertJsonValidationErrors(['email', 'password']);
});

it('rejects invalid registration data', function ($field, $value) {
    $this->postJson('/api/register', [$field => $value] + $this->account)
        ->assertUnprocessable()->assertJsonValidationErrors($field);
    $this->assertGuest();
})->with([
    ['first_name', str_repeat('a', 101)], ['last_name', '  '], ['email', 'bad'],
    ['password', 'abc'], ['password', str_repeat('ř', 37)], ['password', "abc\0d"],
]);

it('accepts a four character password and prevents duplicate registrations', function () {
    $this->postJson('/api/register', ['password' => '1234'] + $this->account)->assertCreated();
    $this->postJson('/api/logout')->assertNoContent();
    $this->postJson('/api/register', ['email' => 'eva@example.test'] + $this->account)
        ->assertUnprocessable()->assertJsonValidationErrors('email');
    $this->assertGuest();
});

it('rotates the session on login and invalidates it on logout', function () {
    $this->seed();
    $this->getJson('/api/session');
    $guestId = session()->getId();
    $this->postJson('/api/login', ['email' => 'MARTIN@srpon.test', 'password' => 'keyboard'])
        ->assertOk()->assertExactJson(['user' => User::sole()->only('id', 'first_name', 'last_name', 'email')]);
    $sessionId = session()->getId();
    expect($sessionId)->not->toBe($guestId);
    $this->postJson('/api/logout')->assertNoContent();
    expect(session()->getId())->not->toBe($sessionId);
    $this->getJson('/api/session')->assertExactJson(['user' => null]);
    $this->get('/api/todos')->assertUnauthorized();
    $this->postJson('/api/logout')->assertUnauthorized();
});

it('gives the same error for all invalid credentials', function ($email, $password) {
    $this->seed();
    $this->postJson('/api/login', compact('email', 'password'))
        ->assertUnprocessable()->assertExactJson(['message' => 'Invalid email or password.']);
    $this->assertGuest();
})->with([
    ['martin@srpon.test', 'x'], ['unknown@example.test', 'keyboard'],
    ['invalid', 'keyboard'], ['martin@srpon.test', str_repeat('a', 73)],
    ['martin@srpon.test', "keyboard\0x"], ['martin@srpoň.test', 'keyboard'],
]);

it('throttles failed attempts per address, resetting on success', function () {
    $this->seed();
    $login = ['email' => 'martin@srpon.test', 'password' => 'keyboard'];
    $bad = ['password' => 'oops'] + $login;
    $this->postJson('/api/login', $bad)->assertUnprocessable();
    $this->postJson('/api/login', $login)->assertOk();
    $this->postJson('/api/logout')->assertNoContent();
    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/login', $bad)->assertUnprocessable();
    }
    $this->postJson('/api/login', $login)->assertTooManyRequests()->assertHeader('Retry-After');
    $this->postJson('/api/login', $this->account)->assertUnprocessable();
    $this->travel(61)->seconds();
    $this->postJson('/api/login', $login)->assertOk();
});

it('limits registration attempts by IP', function () {
    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/register')->assertUnprocessable();
    }
    $this->postJson('/api/register', $this->account)->assertTooManyRequests()->assertHeader('Retry-After');
});

it('seeds only once and scopes the list to its owner', function () {
    config(['todos.prefix' => 'ABC', 'todos.digits' => 3]);
    $this->seed();
    $demo = User::sole();
    $this->actingAs($demo)->getJson('/api/todos')->assertJsonCount(4, 'todos')
        ->assertJsonPath('todos.0.key', 'ABC001')->assertJsonPath('todos.0.done', true)
        ->assertJsonPath('todos.3.done', false);

    $this->postJson('/api/logout');
    $this->postJson('/api/register', $this->account)->assertCreated();
    $this->getJson('/api/todos?user_id='.$demo->id)->assertExactJson(['todos' => []]);
    $demo->todos()->delete();
    $this->seed();
    expect($demo->todos()->count())->toBe(0);
    $this->assertDatabaseCount('users', 2);
});
