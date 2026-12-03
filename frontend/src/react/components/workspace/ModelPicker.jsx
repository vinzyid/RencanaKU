import { useProject } from '../../context/ProjectContext.jsx';

const BRANDS = { gpt: 'GPT', glm: 'GLM', deepseek: 'DeepSeek' };

/** "claude-sonnet-5.5" -> "Claude Sonnet 5.5" */
function modelLabel(id) {
    return id
        .split('/').pop()
        .split('-')
        .map((part) => BRANDS[part.toLowerCase()] || part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

export default function ModelPicker({ disabled = false }) {
    const { models, model, setModel } = useProject();
    if (models.length < 2) return null;

    return (
        <select
            value={model}
            disabled={disabled}
            onChange={(e) => setModel(e.target.value)}
            aria-label="Pilih model AI"
            title="Pilih model AI"
            className="max-w-[11rem] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5B4DF6] disabled:opacity-50"
        >
            {models.map((id) => <option key={id} value={id}>{modelLabel(id)}</option>)}
        </select>
    );
}
