import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { brandLogo, sun, moon, arrowRight, menu, close as closeIcon } from '../../utils/icons.js';
import { initialsOf } from '../../utils/format.js';
import {
    BerandaSection,
    FiturSection,
    CaraKerjaSection,
    TestimoniSection,
    FaqSection,
} from './LandingSections.jsx';

const TABS = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'fitur', label: 'Fitur' },
    { id: 'cara-kerja', label: 'Cara Kerja' },
    { id: 'testimoni', label: 'Testimoni' },
    { id: 'faq', label: 'FAQ' },
];

export default function LandingPage() {
    const [tab, setTab] = useState('beranda');
    const { theme, toggleTheme } = useTheme();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const { isAuthenticated, user } = useAuth();

    const [menuOpen, setMenuOpen] = useState(false);

    const goAuth = (mode) => navigate('/auth', { state: { mode } });
    const goDashboard = () => navigate(user?.is_admin ? '/admin/overview' : '/app/dashboard');
    const pickTab = (id) => {
        setTab(id);
        setMenuOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Tutup menu HP dengan Esc atau bila layar melebar ke ukuran desktop.
    useEffect(() => {
        if (!menuOpen) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
        const onResize = () => { if (window.innerWidth >= 768) setMenuOpen(false); };
        window.addEventListener('keydown', onKey);
        window.addEventListener('resize', onResize);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', onResize);
        };
    }, [menuOpen]);

    return (
        <div className="min-h-screen bg-[#F8F9FD] dark:bg-[#0B0D14] flex flex-col transition-colors duration-200">
            <header className="sticky top-0 z-30 w-full border-b border-slate-200 dark:border-slate-800 bg-[#F8F9FD]/80 dark:bg-[#0B0D14]/80 backdrop-blur-md">
                <div className="w-full max-w-7xl mx-auto pl-4 pr-2 sm:px-6 py-2.5 sm:py-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 sm:gap-3 cursor-pointer min-w-0" onClick={() => pickTab('beranda')}>
                        <span dangerouslySetInnerHTML={{ __html: brandLogo }} />
                        <span className="text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">RencanaKU</span>
                    </div>

                    <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
                        {TABS.map((t) => (
                            <button
                                key={t.id}
                                onClick={() => setTab(t.id)}
                                className={tab === t.id
                                    ? 'text-[#5B4DF6] font-bold border-b-2 border-[#5B4DF6] pb-0.5'
                                    : 'text-slate-600 dark:text-slate-300 hover:text-[#5B4DF6] transition'}
                            >
                                {t.label}
                            </button>
                        ))}
                    </nav>

                    <div className="flex items-center gap-1 sm:gap-3 shrink-0">
                        <button onClick={toggleTheme} aria-label="Ganti tema" className="p-1.5 sm:p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                            <span dangerouslySetInnerHTML={{ __html: theme === 'dark' ? sun : moon }} />
                        </button>
                        {isAuthenticated ? (
                            <>
                                <button
                                    onClick={goDashboard}
                                    className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                    title={user?.email || undefined}
                                >
                                    {user ? (
                                        <>
                                            <span className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-tr from-[#5B4DF6] to-indigo-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                                                {initialsOf(user.name)}
                                            </span>
                                            <span className="hidden lg:block max-w-[140px] truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                {user.name}
                                            </span>
                                        </>
                                    ) : (
                                        // Profil masih dimuat: tampilkan placeholder, bukan nama palsu.
                                        <>
                                            <span className="w-8 h-8 shrink-0 rounded-lg bg-slate-200 dark:bg-slate-700 animate-pulse" />
                                            <span className="hidden lg:block w-24 h-3.5 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                                        </>
                                    )}
                                </button>
                                <button onClick={goDashboard} className="btn-primary text-xs sm:text-sm px-3 sm:px-5 py-1.5 sm:py-2.5 !rounded-lg sm:!rounded-xl flex items-center gap-1 whitespace-nowrap">
                                    Dashboard <span className="hidden sm:flex" dangerouslySetInnerHTML={{ __html: arrowRight }} />
                                </button>
                            </>
                        ) : (
                            <>
                                <button onClick={() => goAuth('login')} className="px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-[#5B4DF6] transition">Masuk</button>
                                <button onClick={() => goAuth('register')} className="btn-primary text-xs sm:text-sm px-3 sm:px-5 py-1.5 sm:py-2.5 !rounded-lg sm:!rounded-xl">Daftar</button>
                            </>
                        )}
                        <button
                            onClick={() => setMenuOpen((v) => !v)}
                            className="md:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
                            aria-expanded={menuOpen}
                            aria-controls="landing-mobile-nav"
                        >
                            <span className="flex items-center" dangerouslySetInnerHTML={{ __html: menuOpen ? closeIcon : menu }} />
                        </button>
                    </div>
                </div>

                {/* Menu navigasi untuk HP: turun di bawah header. */}
                {menuOpen && (
                    <nav id="landing-mobile-nav" className="md:hidden border-t border-slate-200 dark:border-slate-800 px-3 py-2">
                        {TABS.map((t) => (
                            <button
                                key={t.id}
                                onClick={() => pickTab(t.id)}
                                className={`w-full text-left rounded-lg px-3 py-2.5 text-sm transition ${tab === t.id ? 'font-bold text-[#5B4DF6] bg-indigo-50 dark:bg-indigo-950/40' : 'font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </nav>
                )}
            </header>
            {menuOpen && <div onClick={() => setMenuOpen(false)} aria-hidden="true" className="md:hidden fixed inset-0 z-20 bg-slate-900/30" />}

            {tab === 'fitur' && <FiturSection />}
            {tab === 'cara-kerja' && <CaraKerjaSection />}
            {tab === 'testimoni' && <TestimoniSection />}
            {tab === 'faq' && <FaqSection />}
            {tab === 'beranda' && (
                <BerandaSection
                    onStart={() => (isAuthenticated ? goDashboard() : goAuth('register'))}
                    onDemo={() => {
                        setTab('fitur');
                        showToast('Menampilkan fitur unggulan RencanaKU. 💡', 'info');
                    }}
                />
            )}
        </div>
    );
}
