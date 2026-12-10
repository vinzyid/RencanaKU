import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { timeAgo } from '../../utils/format.js';
import { send } from '../../utils/icons.js';

// HP: setiap bagian dashboard diberi bingkai sendiri agar terpisah jelas.
const MOBILE_CARD = 'max-md:rounded-xl max-md:border max-md:border-slate-200 max-md:bg-white max-md:p-4 dark:max-md:border-slate-800 dark:max-md:bg-[#121624]';

const STAT_BORDERS = ['', 'border-l', 'border-t lg:border-t-0 lg:border-l', 'border-t border-l lg:border-t-0'];

// Harus sama dengan ProjectFlow::STAGES di backend.
const STAGES = [
    { id: 'input_idea', label: 'Input ide', hint: 'Belum ada draft PRD' },
    { id: 'clarification', label: 'Klarifikasi', hint: 'Menjawab pertanyaan AI' },
    { id: 'validation', label: 'Validasi', hint: 'Cek ambiguitas & kontradiksi' },
    { id: 'documentation', label: 'Dokumentasi', hint: 'Siap difinalisasi' },
    { id: 'export', label: 'Final', hint: 'PRD siap diunduh' },
];
const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.id, s.label]));

// Keterangan singkat proyek: tahap sekarang + versi PRD terakhir.
function projectMeta(p) {
    const stage = STAGE_LABEL[p.stage] || 'Input ide';
    const version = p.latest_version?.version_number;
    return version ? `${stage} · versi ${version}` : stage;
}

function StatusLabel({ final }) {
    return (
        <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${final ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#5B4DF6] dark:text-indigo-300'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${final ? 'bg-emerald-500' : 'bg-[#5B4DF6]'}`} />
            {final ? 'Final' : 'Draft'}
        </span>
    );
}

export default function DashboardView() {
    const { user, projects, refreshProjects } = useAuth();

    // Selalu ambil status terbaru (mis. PRD baru difinalisasi) saat Dashboard dibuka.
    useEffect(() => { refreshProjects({ silent: true }).catch(() => {}); }, [refreshProjects]);
    const navigate = useNavigate();
    const [idea, setIdea] = useState('');

    const firstName = user?.name?.split(' ')[0] || 'Pengguna';
    const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    const isFinal = (p) => p.latest_version?.status === 'finalized';
    const sorted = [...projects].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    const total = projects.length;
    const finalized = projects.filter(isFinal).length;
    const drafts = total - finalized;
    const pct = total ? Math.round((finalized / total) * 100) : 0;
    const recent = sorted.slice(0, 6);
    const continueProject = sorted.find((p) => !isFinal(p));
    const byStage = projects.reduce((acc, p) => {
        const key = p.stage || 'input_idea';
        (acc[key] ||= []).push(p);
        return acc;
    }, {});
    Object.values(byStage).forEach((list) => list.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)));
    const thisWeek = projects.filter((p) => Date.now() - new Date(p.created_at).getTime() < 7 * 864e5).length;

    const stats = [
        { label: 'Total proyek', value: total },
        { label: 'Masih draft', value: drafts },
        { label: 'PRD final', value: finalized },
        { label: 'Dibuat minggu ini', value: thisWeek },
    ];

    const summary = total === 0
        ? 'Belum ada proyek. Tulis ide pertamamu di bawah, sisanya kita susun bareng.'
        : `Ada ${drafts} proyek yang masih draft dan ${finalized} PRD yang sudah final.`;

    const startIdea = (e) => {
        e.preventDefault();
        const value = idea.trim();
        if (!value) return;
        navigate('/app/new', { state: { prefill: value, autoSubmit: true } });
    };

    return (
        <div className="w-full max-w-[1520px] space-y-3 md:space-y-8">
            <header className={`grid grid-cols-1 xl:grid-cols-12 gap-3 sm:gap-6 xl:items-end ${MOBILE_CARD}`}>
                <div className="xl:col-span-6">
                    <p className="text-xs text-slate-400 first-letter:uppercase">{today}</p>
                    <h1 className="mt-0.5 text-xl sm:text-[2.5rem] leading-tight font-bold tracking-tight text-slate-900 dark:text-white font-heading">
                        Halo, {firstName}.
                    </h1>
                    <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">{summary}</p>
                </div>

                <form onSubmit={startIdea} className="xl:col-span-6 flex items-center gap-2 w-full max-w-2xl xl:max-w-none rounded-lg border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-[#121624] pl-3 sm:pl-4 pr-1 sm:pr-1.5 py-0.5 sm:py-1.5 max-md:bg-slate-50 dark:max-md:bg-slate-800/50 focus-within:border-[#5B4DF6] transition-colors">
                    <input
                        value={idea}
                        onChange={(e) => setIdea(e.target.value)}
                        placeholder="Punya ide baru? Ceritakan di sini…"
                        className="flex-1 min-w-0 bg-transparent text-[13px] sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none py-1.5"
                    />
                    <button type="submit" disabled={!idea.trim()} className="shrink-0 inline-flex items-center gap-2 rounded-md bg-[#5B4DF6] hover:bg-[#4E3FE3] p-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-white transition-colors disabled:opacity-40">
                        <span className="hidden sm:inline">Mulai</span>
                        <span className="flex items-center rotate-90" dangerouslySetInnerHTML={{ __html: send }} />
                    </button>
                </form>
            </header>

            <section className="grid grid-cols-2 gap-2 md:hidden">
                {stats.map((s, i) => (
                    <div key={s.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121624] px-3.5 py-3">
                        <div className={`text-xl font-bold tabular-nums font-heading leading-none ${i === 0 ? 'text-[#5B4DF6]' : 'text-slate-900 dark:text-white'}`}>{s.value}</div>
                        <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">{s.label}</div>
                    </div>
                ))}
            </section>

            <section className="hidden md:grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121624]">
                {stats.map((s, i) => (
                    <div key={s.label} className={`px-4 py-3.5 sm:px-5 sm:py-5 border-slate-200 dark:border-slate-800 ${STAT_BORDERS[i]}`}>
                        <div className={`text-2xl sm:text-3xl font-bold tabular-nums tracking-tight font-heading ${i === 0 ? 'text-[#5B4DF6]' : 'text-slate-900 dark:text-white'}`}>{s.value}</div>
                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{s.label}</div>
                    </div>
                ))}
            </section>

            {/* Alur proyek: posisi setiap proyek di 5 tahap pembuatan PRD. */}
            {total > 0 && (
                <section className={MOBILE_CARD}>
                    <div className="flex items-baseline justify-between border-b border-slate-900/80 dark:border-slate-300/60 pb-2">
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white font-heading">Alur proyek</h2>
                        <span className="hidden sm:inline text-[11px] text-slate-400">Posisi tiap proyek di tahap pembuatan PRD</span>
                    </div>
                    <div className="mt-3 md:mt-4 flex lg:grid lg:grid-cols-5 gap-2.5 md:gap-3 overflow-x-auto snap-x pb-1">
                        {STAGES.map((stage, i) => {
                            const items = byStage[stage.id] || [];
                            const last = i === STAGES.length - 1;
                            return (
                                <div key={stage.id} className="snap-start shrink-0 w-[12.5rem] md:w-[15rem] lg:w-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white max-md:bg-slate-50 dark:bg-[#121624] dark:max-md:bg-slate-800/40 p-3 md:p-4 flex flex-col">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                            <span className="font-mono text-[11px] text-slate-400 tabular-nums">{i + 1}</span>
                                            {stage.label}
                                        </span>
                                        <span className={`text-lg font-bold tabular-nums font-heading ${items.length ? (last ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white') : 'text-slate-300 dark:text-slate-600'}`}>{items.length}</span>
                                    </div>
                                    <p className="mt-0.5 text-[11px] text-slate-400">{stage.hint}</p>
                                    <ul className="mt-3 space-y-1 border-t border-slate-100 dark:border-slate-800 pt-2.5 flex-1">
                                        {items.slice(0, 3).map((p) => (
                                            <li key={p.id}>
                                                <button
                                                    onClick={() => navigate(last ? `/app/projects/${p.id}/documentation` : `/app/projects/${p.id}`)}
                                                    className="w-full text-left text-xs text-slate-600 dark:text-slate-300 truncate py-1 hover:text-[#5B4DF6] transition-colors"
                                                    title={p.title}
                                                >
                                                    {p.title}
                                                </button>
                                            </li>
                                        ))}
                                        {items.length > 3 && <li className="text-[11px] text-slate-400 py-1">+{items.length - 3} lainnya</li>}
                                        {items.length === 0 && <li className="text-[11px] text-slate-400 py-1">Belum ada</li>}
                                    </ul>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-10">
                <section className={`lg:col-span-8 ${MOBILE_CARD}`}>
                    <div className="flex items-baseline justify-between border-b border-slate-900/80 dark:border-slate-300/60 pb-2">
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white font-heading">Proyek terbaru</h2>
                        {total > 0 && <button onClick={() => navigate('/app/projects')} className="text-xs font-medium text-slate-500 hover:text-[#5B4DF6] transition-colors">Semua proyek →</button>}
                    </div>

                    {recent.length > 0 ? (
                        <ol className="max-md:[&>li:last-child>button]:border-b-0">
                            {recent.map((p, i) => (
                                <li key={p.id}>
                                    <button
                                        onClick={() => navigate(`/app/projects/${p.id}`)}
                                        className="group w-full grid grid-cols-[1.5rem_1fr_auto] sm:grid-cols-[2rem_1fr_auto] items-baseline gap-x-2.5 sm:gap-x-3 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800 text-left"
                                    >
                                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                                        <span className="min-w-0">
                                            <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-[#5B4DF6] transition-colors">{p.title}</span>
                                            <span className="block text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{projectMeta(p)}</span>
                                        </span>
                                        <span className="flex flex-col items-end gap-1 shrink-0">
                                            <StatusLabel final={isFinal(p)} />
                                            <span className="text-[11px] text-slate-400 whitespace-nowrap">{timeAgo(p.updated_at)}</span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <div className="py-12 text-sm text-slate-500 dark:text-slate-400">
                            Daftar ini masih kosong. Proyek yang kamu mulai akan muncul di sini dan di sidebar.
                            <button onClick={() => navigate('/app/templates')} className="block mt-3 text-xs font-semibold text-[#5B4DF6] hover:underline">Atau mulai dari template →</button>
                        </div>
                    )}
                </section>

                <aside className="lg:col-span-4 space-y-3 md:space-y-8">
                    <section className={MOBILE_CARD}>
                        <h2 className="border-b border-slate-900/80 dark:border-slate-300/60 pb-2 text-sm font-bold text-slate-900 dark:text-white font-heading">Progres PRD</h2>
                        <div className="pt-4">
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white font-heading">{pct}%</span>
                                <span className="text-xs text-slate-500">sudah final</span>
                            </div>
                            <div className="mt-3 h-1 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-[#5B4DF6] rounded-full transition-[width] duration-500" style={{ width: `${pct}%` }} />
                            </div>
                            <p className="mt-2 text-[11px] text-slate-400 tabular-nums">{finalized} dari {total} proyek</p>
                        </div>
                    </section>

                    <section className={MOBILE_CARD}>
                        <h2 className="border-b border-slate-900/80 dark:border-slate-300/60 pb-2 text-sm font-bold text-slate-900 dark:text-white font-heading">Lanjutkan</h2>
                        {continueProject ? (
                            <div className="pt-4">
                                <div className="text-sm font-semibold text-slate-900 dark:text-white">{continueProject.title}</div>
                                <div className="mt-0.5 text-xs text-slate-500">{projectMeta(continueProject)} · {timeAgo(continueProject.updated_at)}</div>
                                <button onClick={() => navigate(`/app/projects/${continueProject.id}`)} className="mt-3 text-xs font-semibold text-[#5B4DF6] hover:underline">Lanjutkan chat →</button>
                            </div>
                        ) : (
                            <p className="pt-4 text-xs text-slate-500 leading-relaxed">Tidak ada draft yang menunggu. Semua proyekmu sudah final atau belum dimulai.</p>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    );
}
