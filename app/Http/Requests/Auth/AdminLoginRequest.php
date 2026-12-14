<?php

namespace App\Http\Requests\Auth;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AdminLoginRequest extends FormRequest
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
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ];
    }

    /**
     * Attempt to authenticate the admin request's credentials using the web guard.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function authenticate(): User
    {
        $credentials = $this->only('email', 'password');

        if (! Auth::guard('web')->attempt($credentials, $this->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => 'Email atau password admin tidak valid.',
            ]);
        }

        /** @var User $user */
        $user = Auth::guard('web')->user();
        $role = $user->effectiveRoleName();

        if (! in_array($role, ['super_admin', 'admin_kpu', 'bawaslu', 'saksi'], true)) {
            Auth::guard('web')->logout();

            throw ValidationException::withMessages([
                'email' => 'Akun ini tidak memiliki hak akses ke panel admin.',
            ]);
        }

        if ($user->role_id === null) {
            $roleId = Role::query()->where('name', $role)->value('id');
            if ($roleId !== null) {
                $user->forceFill(['role_id' => $roleId])->saveQuietly();
            }
        }

        return $user;
    }
}
