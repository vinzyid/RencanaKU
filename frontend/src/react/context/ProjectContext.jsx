import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../utils/api.js';
import { useAuth } from './AuthContext.jsx';

const MODEL_KEY = 'rencanaku_ai_model';

const ProjectContext = createContext(null);

export function ProjectProvider({ children }) {
    const [project, setProject] = useState(null);
    const [messages, setMessages] = useState([]);
    const [prd, setPrd] = useState(null);
    const [diff, setDiff] = useState([]);
    const [stage, setStage] = useState('input_idea');
    const [validation, setValidation] = useState({ ambiguities: 0, contradictions: 0, can_finalize: false });
    const [prdStatus, setPrdStatus] = useState('idle');
    const [prdError, setPrdError] = useState(null);
    // Pesan user yang sedang diproses AI (atau gagal diproses). Server baru
    // memasukkannya ke thread setelah AI selesai, jadi UI menampilkannya dari sini.
    const [pendingMessage, setPendingMessage] = useState(null);
    const [isAiTyping, setIsAiTyping] = useState(false);
    const [activeDocTab, setActiveDocTab] = useState('preview');
    const pollRef = useRef(null);
    const { user } = useAuth();
    const [models, setModels] = useState([]);
    const [model, setModelState] = useState('');

    const userId = user?.id;
    useEffect(() => {
        if (!userId) return undefined;
        let cancelled = false;
        api('/ai-models', { silent: true })
            .then((data) => {
                if (cancelled) return;
                let saved = null;
                try { saved = localStorage.getItem(MODEL_KEY); } catch { /* abaikan */ }
                setModels(data.models);
                setModelState(data.models.includes(saved) ? saved : data.default);
            })
            .catch(() => { /* tanpa daftar model, backend memakai default */ });
        return () => { cancelled = true; };
    }, [userId]);

    const setModel = useCallback((value) => {
        setModelState(value);
        try { localStorage.setItem(MODEL_KEY, value); } catch { /* abaikan */ }
    }, []);

    const applyProjectPayload = useCallback((data) => {
        setProject(data.project || null);
        setMessages(data.messages || []);
        setPrd(data.prd || null);
        setDiff(data.diff || []);
        setStage(data.stage || 'input_idea');
        setValidation(data.validation || { ambiguities: 0, contradictions: 0, can_finalize: false });
        setPrdStatus(data.prd_status || data.project?.prd_status || 'idle');
        setPrdError(data.prd_error || null);
        setPendingMessage(data.pending_message || null);
    }, []);

    const resetProjectState = useCallback(() => {
        setProject(null);
        setMessages([]);
        setPrd(null);
        setDiff([]);
        setStage('input_idea');
        setValidation({ ambiguities: 0, contradictions: 0, can_finalize: false });
        setPrdStatus('idle');
        setPrdError(null);
        setPendingMessage(null);
        setIsAiTyping(false);
        setActiveDocTab('preview');
        if (pollRef.current) clearInterval(pollRef.current);
    }, []);

    const openProject = useCallback(async (id) => {
        const data = await api(`/projects/${id}`);
        applyProjectPayload(data);
        return data;
    }, [applyProjectPayload]);

    const pollProjectUntilIdle = useCallback(async (projectId) => {
        const intervalMs = 2000;
        // Sedikit di atas batas job di server (300 detik), supaya status akhir
        // (berhasil/gagal) dari worker selalu sempat terbaca.
        const maxMs = 6 * 60 * 1000;
        const startedAt = Date.now();

        while (Date.now() - startedAt < maxMs) {
            await new Promise((resolve) => setTimeout(resolve, intervalMs));
            try {
                // Polling latar belakang: chat sudah punya indikator "sedang
                // memproses" sendiri, jadi jangan picu indikator loading global.
                const data = await api(`/projects/${projectId}`, { silent: true });
                applyProjectPayload(data);
                if ((data.prd_status || data.project?.prd_status) !== 'processing') {
                    return data.prd_error || null;
                }
            } catch {
                // retry sampai timeout
            }
        }
        return 'Proses masih berjalan lebih lama dari biasanya. Muat ulang halaman ini beberapa saat lagi.';
    }, [applyProjectPayload]);

    // Dipakai saat membuka proyek yang masih diproses (mis. setelah refresh).
    const resumeIfProcessing = useCallback(async (data, projectId) => {
        if ((data?.prd_status || data?.project?.prd_status) !== 'processing') return null;
        setIsAiTyping(true);
        try {
            const err = await pollProjectUntilIdle(projectId);
            if (err) setPrdError(err);
            return err;
        } finally {
            setIsAiTyping(false);
        }
    }, [pollProjectUntilIdle]);

    const sendMessage = useCallback(async (content, projectIdOverride = null) => {
        if (!content) return;
        const projectId = projectIdOverride || project?.id;
        if (!projectId) return;

        setPendingMessage(content);
        setPrdError(null);
        setIsAiTyping(true);

        try {
            const data = await api(`/projects/${projectId}/messages`, { method: 'POST', body: JSON.stringify({ content, model: model || null }) });
            applyProjectPayload(data);
            if ((data.prd_status || data.project?.prd_status) === 'processing') {
                const err = await pollProjectUntilIdle(projectId);
                if (err) setPrdError(err);
                return err;
            }
            return null;
        } catch (err) {
            // Pesan tetap ditampilkan sebagai bubble gagal agar bisa dikirim ulang.
            setPendingMessage(content);
            setPrdError(err.message || 'Pesan gagal terkirim. Coba kirim ulang.');
            return err.message;
        } finally {
            setIsAiTyping(false);
        }
    }, [project, model, applyProjectPayload, pollProjectUntilIdle]);

    const finalize = useCallback(async () => {
        const data = await api(`/projects/${project.id}/finalize`, { method: 'POST' });
        applyProjectPayload(data);
        return data;
    }, [project, applyProjectPayload]);

    const createProject = useCallback(async (payload) => {
        const data = await api('/projects', { method: 'POST', body: JSON.stringify(payload) });
        applyProjectPayload(data);
        return data;
    }, [applyProjectPayload]);

    const value = {
        project, messages, prd, diff, stage, validation, prdStatus, prdError, pendingMessage, isAiTyping, activeDocTab,
        models, model, setModel,
        setActiveDocTab, applyProjectPayload, resetProjectState, openProject,
        pollProjectUntilIdle, resumeIfProcessing, sendMessage, finalize, createProject, setIsAiTyping, setProject, setPrd, setValidation, setStage,
    };

    return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProject() {
    const ctx = useContext(ProjectContext);
    if (!ctx) throw new Error('useProject must be used within ProjectProvider');
    return ctx;
}
