import { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Send, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const starterQuestions = [
    'What does my portfolio health score mean?',
    'Which sector is most concentrated?',
    'Explain my stress test.',
];

const PortfolioAssistant = () => {
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState([
        { role: 'assistant', text: 'Hi! I can explain your portfolio, diversification, alerts, and Insights. I provide educational information, not financial advice.' },
    ]);
    const listRef = useRef(null);

    useEffect(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages, loading]);

    if (!user) return null;

    const sendMessage = async (question = input) => {
        const message = question.trim();
        if (!message || loading) return;
        setMessages((current) => [...current, { role: 'user', text: message }]);
        setInput('');
        setLoading(true);
        try {
            const { data } = await api.post('/chat', { message });
            setMessages((current) => [...current, { role: 'assistant', text: data.reply }]);
        } catch (error) {
            setMessages((current) => [...current, { role: 'assistant', error: true, text: error.response?.data?.message || 'I could not answer right now. Please try again.' }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed bottom-5 right-5 z-50">
            {open && (
                <section className="mb-3 flex h-[30rem] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                    <header className="flex items-center justify-between bg-blue-600 px-4 py-3 text-white">
                        <div className="flex items-center gap-2"><Sparkles size={18} /><div><h2 className="font-semibold">Equity Ease Assistant</h2><p className="text-xs text-blue-100">Private portfolio insights</p></div></div>
                        <button onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded p-1 hover:bg-blue-500"><X size={20} /></button>
                    </header>
                    <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950">
                        {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${message.role === 'user' ? 'ml-auto bg-blue-600 text-white' : message.error ? 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200' : 'bg-white text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-100'}`}>{message.text}</div>)}
                        {loading && <div className="flex w-fit items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm text-slate-500 shadow-sm dark:bg-slate-800"><Loader2 size={16} className="animate-spin" /> Thinking…</div>}
                        {messages.length === 1 && <div className="flex flex-wrap gap-2">{starterQuestions.map((question) => <button key={question} onClick={() => sendMessage(question)} className="rounded-full border border-blue-200 bg-white px-3 py-1 text-left text-xs text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-200">{question}</button>)}</div>}
                    </div>
                    <form onSubmit={(event) => { event.preventDefault(); sendMessage(); }} className="flex gap-2 border-t border-slate-200 p-3 dark:border-slate-700">
                        <input value={input} onChange={(event) => setInput(event.target.value)} maxLength={1200} placeholder="Ask about your portfolio…" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white" />
                        <button disabled={loading || !input.trim()} className="rounded-xl bg-blue-600 p-2 text-white disabled:opacity-50" aria-label="Send message"><Send size={18} /></button>
                    </form>
                </section>
            )}
            <button onClick={() => setOpen((current) => !current)} className="flex items-center gap-2 rounded-full bg-blue-600 px-5 py-3 font-semibold text-white shadow-lg transition hover:bg-blue-700" aria-label="Open portfolio assistant"><Bot size={21} /> Ask Assistant</button>
        </div>
    );
};

export default PortfolioAssistant;
