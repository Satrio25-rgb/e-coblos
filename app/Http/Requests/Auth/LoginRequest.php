<?php

namespace App\Http\Requests\Auth;

use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use App\Models\Periode;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\Rule|array|string>
     */
    public function rules(): array
    {
        return [
            'nim' => ['required', 'string'], // Validasi email diganti menjadi nim
            'password' => ['required', 'string'],
        ];
    }

    /**
     * Attempt to authenticate the request's credentials.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        // Menggunakan guard 'voter' dan mengecek 'nim'
        if (! Auth::guard('voter')->attempt($this->only('nim', 'password'), $this->boolean('remember'))) {
            RateLimiter::hit($this->throttleKey());

            throw ValidationException::withMessages([
                'nim' => trans('auth.failed'), // Pesan error diarahkan ke input nim
            ]);
        }

        if (! Auth::guard('voter')->user()->is_active) {
            Auth::guard('voter')->logout();
            RateLimiter::hit($this->throttleKey());

            throw ValidationException::withMessages([
                'nim' => 'Akun voter tidak aktif.',
            ]);
        }

        $voter = Auth::guard('voter')->user();
        $hasActiveDpt = $voter->voterPeriods()
            ->where('status', 'ACTIVE')
            ->whereHas('periode', fn ($query) => $query->where('status', 'OPEN'))
            ->exists();

        if (! $hasActiveDpt) {
            Auth::guard('voter')->logout();
            RateLimiter::hit($this->throttleKey());

            throw ValidationException::withMessages([
                'nim' => 'Anda tidak terdaftar aktif pada DPT periode pemilihan yang sedang dibuka.',
            ]);
        }

        RateLimiter::clear($this->throttleKey());
    }

    /**
     * Ensure the login request is not rate limited.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 5)) {
            return;
        }

        event(new Lockout($this));

        $seconds = RateLimiter::availableIn($this->throttleKey());

        throw ValidationException::withMessages([
            'nim' => trans('auth.throttle', [ // Pesan error limit diarahkan ke input nim
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]),
        ]);
    }

    /**
     * Get the rate limiting throttle key for the request.
     */
    public function throttleKey(): string
    {
        // Menggunakan input nim untuk key pembatasan login
        return Str::transliterate(Str::lower($this->string('nim')).'|'.$this->ip());
    }
}
