import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useProject } from '../../context/ProjectContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import ModelPicker from './ModelPicker.jsx';
import { STEPS, stageLabel, timeAgo, nl2br, esc } from '../../utils/format.js';
import { chevronLeft, paperclip, send, fileMd, check, spinner } from '../../utils/icons.js';

function Stepper({ stage }) {
    const currentIndex = STEPS.findIndex((s) => s.id === stage);

    const activeStep = STEPS[currentIndex];

    return (
        <>
        <div className="flex items-center justify-between relative">
            {STEPS.map((step, idx) => {
                const isCompleted = idx < currentIndex;
                const isActive = idx === currentIndex;
                const circleClass = isCompleted
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25'
                    : isActive
                        ? 'bg-[#5B4DF6] text-white ring-4 ring-indigo-100 dark:ring-indigo-950 shadow-md shadow-indigo-500/25'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700';

                return (
                    <div key={step.id} className="contents">
                        <div className="flex items-center gap-3 z-10">
                            <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full ${circleClass} flex items-center justify-center font-bold text-xs transition-all`}>
                                {isCompleted ? '✓' : step.num}
                            </div>
                            <div className="hidden md:block">
                                <div className={`text-xs font-bold ${isActive ? 'text-[#5B4DF6]' : isCompleted ? 'text-slate-800 dark:text-white' : 'text-slate-400 font-heading'}`}>{step.title}</div>
                                <div className="text-[10px] text-slate-400">{step.sub}</div>
                            </div>
                        </div>
                        {idx < STEPS.length - 1 && (
                            <div className={`flex-1 h-[2px] mx-1.5 sm:mx-4 ${idx < currentIndex ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'} transition-all`} />
                        )}
                    </div>
                );
            })}
        </div>
        {activeStep && (
            <div className="md:hidden mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                Langkah {currentIndex + 1} dari {STEPS.length}: <span className="font-semibold text-[#5B4DF6]">{activeStep.title}</span> · {activeStep.sub}
            </div>
        )}
        </>
    );
}

function TypingIndicator() {
    return (
        <div className="flex items-start gap-2.5 sm:gap-3.5">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#5B4DF6] text-white flex items-center justify-center font-bold text-xs shrink-0">R</div>
            <div className="chat-bubble-ai p-3 sm:p-4 space-y-2">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-2">
                    <span>RencanaKU sedang memproses ide kamu...</span>
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                    <div className="w-2 h-2 rounded-full bg-[#5B4DF6] typing-dot" />
                    <div className="w-2 h-2 rounded-full bg-[#5B4DF6] typing-dot" />
                    <div className="w-2 h-2 rounded-full bg-[#5B4DF6] typing-dot" />
                </div>
            </div>
        </div>
    );
}

// Harus sama dengan ApiController::SKIP_CHIP di backend.
const SKIP_CHIP = 'Lewati, langsung buat PRD';

// Bubble pesan user yang belum masuk thread resmi: sedang diproses AI, atau
// gagal diproses sehingga bisa dikirim ulang tanpa mengetik lagi.
function PendingBubble({ content, failed, error, onRetry, onEdit }) {
    return (
        <div className="flex justify-end">
            <div className="space-y-1.5 max-w-[85%] sm:max-w-lg min-w-0">
                <div className={`chat-bubble-user p-3 sm:p-4 text-[13px] sm:text-sm leading-relaxed break-words ${failed ? 'opacity-70' : ''}`} dangerouslySetInnerHTML={{ __html: nl2br(content) }} />
                {failed ? (
                    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 px-1 text-[11px]">
                        <span className="text-red-500">{error || 'Gagal diproses.'}</span>
                        <button onClick={onRetry} className="font-bold text-[#5B4DF6] hover:underline">Kirim ulang</button>
                        <button onClick={onEdit} className="font-semibold text-slate-500 hover:underline">Ubah</button>
                    </div>
                ) : (
                    <div className="text-[10px] text-slate-400 text-right px-1">Terkirim · sedang diproses</div>
                )}
            </div>
        </div>
    );
}

function ChatThread({ messages, onChip }) {
    if (!messages.length) {
        return (
            <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-full bg-[#5B4DF6] text-white flex items-center justify-center font-bold text-xs shrink-0">R</div>
                <div className="space-y-2 max-w-xl">
                    <div className="chat-bubble-ai p-4">
                        <div className="text-xs sm:text-sm leading-relaxed">
                            Halo! Aku <strong>RencanaKU</strong>, siap membantu mengubah ide kamu menjadi PRD yang terstruktur dan bebas kontradiksi.<br /><br />Mau bikin apa hari ini?
                        </div>
                    </div>
                    <div className="text-[10px] text-slate-400 px-1">Baru saja</div>
                </div>
            </div>
        );
    }

    return messages.map((message, i) => {
        const isUser = message.sender === 'user';
        const chips = message.quick_replies || [];

        if (isUser) {
            return (
                <div key={message.id || i} className="flex justify-end">
                    <div className="space-y-1.5 max-w-[85%] sm:max-w-lg min-w-0">
                        <div className="chat-bubble-user p-3 sm:p-4 text-[13px] sm:text-sm leading-relaxed break-words" dangerouslySetInnerHTML={{ __html: nl2br(message.content) }} />
                        <div className="text-[10px] text-slate-400 text-right px-1">Terkirim</div>
                    </div>
                </div>
            );
        }

        return (
            <div key={message.id || i} className="flex items-start gap-2.5 sm:gap-3.5">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#5B4DF6] text-white flex items-center justify-center font-bold text-xs shrink-0">R</div>
                <div className="space-y-2 sm:space-y-3 max-w-xl min-w-0">
                    <div className="chat-bubble-ai p-3 sm:p-4 text-[13px] sm:text-sm leading-relaxed space-y-2 break-words">
                        <div dangerouslySetInnerHTML={{ __html: nl2br(message.content) }} />
                        {chips.length > 0 && (
                            <div className="pt-2 flex flex-wrap gap-2">
                                {chips.map((chip) => (
                                    chip === SKIP_CHIP ? (
                                        <button key={chip} onClick={() => onChip(chip)} title="Sisa pertanyaan diisi asumsi wajar, bisa direvisi nanti" className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-500 dark:text-slate-400 border border-dashed border-slate-300 dark:border-slate-600 hover:border-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition">{chip} →</button>
                                    ) : (
                                        <button key={chip} onClick={() => onChip(chip)} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-[#5B4DF6] dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800 hover:bg-[#5B4DF6] hover:text-white transition">{chip}</button>
                                    )
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="text-[10px] text-slate-400 px-1">{timeAgo(message.created_at)}</div>
                </div>
            </div>
        );
    });
}

export default function ProjectView() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { refreshProjects } = useAuth();
    const { showToast } = useToast();
    const project = useProject();
    const { project: current, messages, stage, prd, validation, isAiTyping, sendMessage, openProject, resetProjectState, finalize, pollProjectUntilIdle, resumeIfProcessing, pendingMessage, prdError, prdStatus } = project;

    const [input, setInput] = useState('');
    const [error, setError] = useState('');
    const [isFinalizing, setIsFinalizing] = useState(false);
    const threadRef = useRef(null);
    const location = useLocation();
    const sentInitialRef = useRef(null);

    useEffect(() => {
        let cancelled = false;

        // Datang dari halaman "New Project" (chat langsung): proyek sudah
        // dibuat dan dimuat ke context, tinggal kirim pesan pertamanya.
        const initialMessage = location.state?.initialMessage;
        if (initialMessage) {
            if (sentInitialRef.current === id) return undefined;
            sentInitialRef.current = id;
            navigate(location.pathname, { replace: true, state: null });
            (async () => {
                await sendMessage(initialMessage, id);
                refreshProjects().catch(() => {});
            })();
            return undefined;
        }

        (async () => {
            try {
                const data = await openProject(id);
                // Masih diproses (mis. halaman di-refresh): lanjutkan pantau statusnya.
                if (!cancelled) await resumeIfProcessing(data, id);
            } catch (err) {
                if (!cancelled) showToast(err.message, 'error');
            }
        })();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, openProject, showToast]);

    useEffect(() => {
        if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }, [messages, isAiTyping, pendingMessage, prdError]);

    if (!current) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="w-8 h-8 border-4 border-indigo-200 border-t-[#5B4DF6] rounded-full animate-spin" />
            </div>
        );
    }

    const handleSend = async (content) => {
        const value = content.trim();
        if (!value) return;
        setError('');
        await sendMessage(value);
        refreshProjects().catch(() => {});
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const value = input;
        setInput('');
        handleSend(value);
    };

    const handleChip = (chip) => {
        if (chip.toLowerCase().includes('dokumen')) {
            navigate(`/app/projects/${id}/documentation`);
            return;
        }
        handleSend(chip);
    };

    const handleBack = () => {
        resetProjectState();
        navigate('/app/new');
    };

    const isFinalized = prd?.status === 'finalized';
    const canFinalize = validation?.can_finalize;

    const handleFinalize = async () => {
        setIsFinalizing(true);
        try {
            const data = await finalize();
            if (data.prd_status === 'processing') await pollProjectUntilIdle(current.id);
            refreshProjects().catch(() => {});
        } catch (err) {
            showToast(err.message || 'Gagal melakukan finalisasi PRD.', 'error');
        } finally {
            setIsFinalizing(false);
        }
    };

    return (
        <div className="space-y-3 sm:space-y-6 max-w-5xl mx-auto">
            <div className="bg-white dark:bg-[#121624] p-3 sm:p-6 rounded-lg border border-slate-200/80 dark:border-slate-800">
                <Stepper stage={stage} />
            </div>

            {/* Di HP tinggi kartu chat mengikuti layar (dikurangi header + stepper). */}
            <div className="bg-white dark:bg-[#121624] rounded-lg border border-slate-200/80 dark:border-slate-800 flex flex-col h-[calc(100dvh-12.5rem)] min-h-[26rem] sm:h-[650px] overflow-hidden">
                <div className="px-2 py-2.5 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                        <button onClick={handleBack} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0" aria-label="Kembali">
                            <span dangerouslySetInnerHTML={{ __html: chevronLeft }} />
                        </button>
                        <div className="min-w-0">
                            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-heading truncate" title={current.title}>{current.title}</h2>
                            <span className="text-[11px] font-semibold text-[#5B4DF6]">{stageLabel(stage)}</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        {!isFinalized && canFinalize && (
                            <button
                                onClick={handleFinalize}
                                disabled={isFinalizing}
                                className="btn-primary text-[11px] px-2.5 sm:px-3.5 py-1.5 font-bold flex items-center gap-1.5 sm:gap-2 bg-emerald-500 hover:bg-emerald-600 border-emerald-500 shadow-emerald-500/25 dark:bg-emerald-600 dark:hover:bg-emerald-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                <span className="w-4 h-4 flex items-center justify-center shrink-0" dangerouslySetInnerHTML={{ __html: isFinalizing ? spinner : check }} />
                                <span>{isFinalizing ? 'Memproses...' : <>Finalisasi<span className="hidden sm:inline"> PRD</span></>}</span>
                            </button>
                        )}
                        {prd && (
                            <button onClick={() => navigate(`/app/projects/${id}/documentation`)} className="btn-secondary text-xs px-2.5 sm:px-3.5 py-1.5 font-bold flex items-center gap-1.5 sm:gap-2" title="Lihat Dokumen PRD">
                                <span className="w-4 h-4 flex items-center justify-center shrink-0" dangerouslySetInnerHTML={{ __html: fileMd }} />
                                <span><span className="hidden sm:inline">Lihat Dokumen </span>PRD</span>
                            </button>
                        )}
                    </div>
                </div>

                <div ref={threadRef} className="flex-1 px-3 py-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4 sm:space-y-6">
                    <ChatThread messages={messages} onChip={handleChip} />
                    {pendingMessage && (
                        <PendingBubble
                            content={pendingMessage}
                            failed={!isAiTyping && prdStatus !== 'processing' && !!prdError}
                            error={prdError}
                            onRetry={() => handleSend(pendingMessage)}
                            onEdit={() => setInput(pendingMessage)}
                        />
                    )}
                    {isAiTyping && <TypingIndicator />}
                </div>

                <div className="p-2.5 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
                    <div className="mb-2 flex items-center gap-2 min-w-0">
                        <span className="text-[11px] text-slate-400 font-medium shrink-0">Model AI</span>
                        <ModelPicker disabled={isAiTyping} />
                    </div>
                    <form onSubmit={handleSubmit} className="flex items-center gap-2 sm:gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg pl-2.5 pr-2 sm:px-4 py-2 sm:py-2.5 focus-within:ring-2 focus-within:ring-[#5B4DF6]">
                        <button type="button" onClick={() => showToast('Upload lampiran akan segera hadir. 🚧', 'info')} className="p-1"><span dangerouslySetInnerHTML={{ __html: paperclip }} /></button>
                        <textarea
                            rows={1}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    e.currentTarget.form.requestSubmit();
                                }
                            }}
                            placeholder="Tulis pesanmu di sini..."
                            className="flex-1 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none resize-none max-h-32"
                        />
                        <div className="hidden sm:block text-[11px] text-slate-400 shrink-0 font-medium">Shift + Enter untuk baris baru</div>
                        <button type="submit" className="w-8 h-8 rounded-full bg-[#5B4DF6] hover:bg-[#4E3FE3] text-white flex items-center justify-center shrink-0 transition">
                            <span dangerouslySetInnerHTML={{ __html: send }} />
                        </button>
                    </form>
                    {error ? <p className="text-xs text-rose-500 font-medium mt-2 px-2">{error}</p> : null}
                </div>
            </div>
        </div>
    );
}
