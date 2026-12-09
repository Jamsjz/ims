import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';

const MORPH_VARS = ['--vt-x1', '--vt-y1', '--vt-x2', '--vt-y2', '--vt-origin-x', '--vt-origin-y'];

function clearMorphOrigin() {
    const style = document.documentElement.style;
    MORPH_VARS.forEach((name) => style.removeProperty(name));
}

if (typeof document !== 'undefined') {
    if ('startViewTransition' in document) {
        document.documentElement.classList.add('vt-supported');
    }

    document.addEventListener(
        'click',
        (e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const link = (e.target as Element | null)?.closest?.('[data-page-link]');
            if (!link) return;
            const rect = link.getBoundingClientRect();
            const root = document.documentElement;
            const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(2)}%`;
            root.style.setProperty('--vt-x1', pct(rect.left, window.innerWidth));
            root.style.setProperty('--vt-y1', pct(rect.top, window.innerHeight));
            root.style.setProperty('--vt-x2', pct(window.innerWidth - rect.right, window.innerWidth));
            root.style.setProperty('--vt-y2', pct(window.innerHeight - rect.bottom, window.innerHeight));
            const main = document.querySelector('.page-enter');
            if (main) {
                const mainRect = main.getBoundingClientRect();
                root.style.setProperty('--vt-origin-x', `${Math.round(rect.left + rect.width / 2 - mainRect.left)}px`);
                root.style.setProperty('--vt-origin-y', `${Math.round(rect.top + rect.height / 2 - mainRect.top)}px`);
            }
        },
        true,
    );
}

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#F53003',
    },
    defaults: {
        visitOptions: (href, options) => ({
            ...options,
            viewTransition: options.preserveState
                ? false
                : (transition) => {
                      transition.finished.catch(clearMorphOrigin);
                  },
        }),
    },
});

router.on('navigate', (event) => {
    if (event.detail.cached) {
        router.reload({ viewTransition: false });
    }
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
