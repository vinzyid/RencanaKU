import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * State menu geser (drawer) untuk layar HP: otomatis tertutup saat pindah
 * halaman, bisa ditutup dengan Esc, dan mengunci scroll halaman di belakangnya.
 */
export function useMobileNav() {
    const [open, setOpen] = useState(false);
    const { pathname } = useLocation();
    const close = useCallback(() => setOpen(false), []);

    useEffect(() => { setOpen(false); }, [pathname]);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return { open, setOpen, close, toggle: () => setOpen((v) => !v) };
}
