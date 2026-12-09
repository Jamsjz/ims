import { useForm } from '@inertiajs/react';
import { Field, inputCls, btnPrimary, LogoMark } from '@/components/ui';
import ToastHost from '@/components/Toasts';

export default function Setup() {
    const form = useForm({ store_name: '', username: '', password: '', password_confirmation: '', kiosk_pin: '' });
    const errors = form.errors as Record<string, string>;
    return (
        <div className="page-enter flex min-h-[100dvh] items-center justify-center bg-bg px-4 py-10 font-sans">
            <form
                className="w-full max-w-sm rounded-2xl border border-line bg-panel p-8"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post('/setup');
                }}
            >
                <span className="mb-4 block">
                    <LogoMark size={30} />
                </span>
                <h1 className="text-xl font-semibold tracking-tight text-ink">Set up your store</h1>
                <p className="mt-1 text-sm text-faint">Creates the single sign-in account and the store record.</p>
                <div className="mt-6 flex flex-col gap-4">
                    <Field label="Store name" error={errors.store_name}>
                        <input
                            className={inputCls}
                            value={form.data.store_name}
                            onChange={(e) => form.setData('store_name', e.target.value)}
                        />
                    </Field>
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
                            autoComplete="new-password"
                        />
                    </Field>
                    <Field label="Confirm password">
                        <input
                            type="password"
                            className={inputCls}
                            value={form.data.password_confirmation}
                            onChange={(e) => form.setData('password_confirmation', e.target.value)}
                            autoComplete="new-password"
                        />
                    </Field>
                    <Field
                        label="Kiosk PIN (optional)"
                        hint="Asked before leaving POS fullscreen."
                        error={errors.kiosk_pin}
                    >
                        <input
                            className={inputCls}
                            inputMode="numeric"
                            value={form.data.kiosk_pin}
                            onChange={(e) => form.setData('kiosk_pin', e.target.value)}
                            placeholder="4 digits"
                        />
                    </Field>
                </div>
                <button type="submit" disabled={form.processing} className={`${btnPrimary} mt-6 w-full justify-center`}>
                    {form.processing ? 'Creating…' : 'Create store'}
                </button>
            </form>
            <ToastHost />
        </div>
    );
}
