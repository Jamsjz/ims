import { useForm } from '@inertiajs/react';
import { Field, inputCls, btnPrimary, LogoMark } from '@/components/ui';
import ToastHost from '@/components/Toasts';

export default function Login() {
    const form = useForm({ username: '', password: '' });
    const errors = form.errors as Record<string, string>;
    return (
        <div className="page-enter flex min-h-[100dvh] items-center justify-center bg-bg px-4 font-sans">
            <form
                className="w-full max-w-sm rounded-2xl border border-line bg-panel p-8"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post('/login');
                }}
            >
                <span className="mb-4 block">
                    <LogoMark size={30} />
                </span>
                <h1 className="text-xl font-semibold tracking-tight text-ink">Sign in</h1>
                <p className="mt-1 text-sm text-faint">One account runs this store.</p>
                <div className="mt-6 flex flex-col gap-4">
                    <Field label="Username" error={errors.username}>
                        <input
                            className={inputCls}
                            value={form.data.username}
                            onChange={(e) => form.setData('username', e.target.value)}
                            autoComplete="username"
                        />
                    </Field>
                    <Field label="Password" error={errors.password}>
                        <input
                            type="password"
                            className={inputCls}
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            autoComplete="current-password"
                        />
                    </Field>
                </div>
                <button type="submit" disabled={form.processing} className={`${btnPrimary} mt-6 w-full justify-center`}>
                    {form.processing ? 'Signing in…' : 'Sign in'}
                </button>
                <a
                    href="/setup"
                    className="mt-4 block text-center text-sm text-muted underline-offset-4 hover:underline"
                >
                    First time? Set up the store
                </a>
            </form>
            <ToastHost />
        </div>
    );
}
