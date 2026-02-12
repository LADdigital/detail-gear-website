import { useState, useRef, useEffect, useCallback } from 'react';
import { MessageCircle, X, Send, Loader2, AlertCircle, RotateCcw } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: Date;
  error?: boolean;
}

const CHAT_API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-webhook`;
const TIMEOUT_MS = 30000;

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [conversationId] = useState(() => crypto.randomUUID());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [open]);

  const sendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setHasInteracted(true);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

      const res = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ message: text, conversationId }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');

      const botText = data.reply || 'Thanks for your message! We\'ll get back to you shortly.';

      setMessages(prev => [
        ...prev,
        { id: crypto.randomUUID(), role: 'bot', text: botText, timestamp: new Date() },
      ]);
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      setMessages(prev => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'bot',
          text: isTimeout
            ? 'Sorry, the request timed out. Please try again.'
            : 'Sorry, something went wrong. Please try again in a moment.',
          timestamp: new Date(),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    sendMessage(trimmed);
  };

  const handleRetry = (msg: ChatMessage) => {
    const idx = messages.indexOf(msg);
    if (idx <= 0) return;
    const userMsg = messages[idx - 1];
    if (userMsg.role !== 'user') return;
    setMessages(prev => prev.filter(m => m.id !== msg.id));
    sendMessage(userMsg.text);
  };

  const handleClearChat = () => {
    setMessages([]);
    setHasInteracted(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex flex-col items-end gap-3 pointer-events-none">
      <div
        className={`transition-all duration-300 ease-out origin-bottom-right ${
          open
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-90 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="w-[360px] max-w-[calc(100vw-40px)] h-[520px] max-h-[calc(100vh-120px)] flex flex-col rounded-2xl border border-white/30 shadow-2xl overflow-hidden backdrop-blur-xl bg-white/75">
          <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-brand-navy to-brand-navy-light text-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm leading-tight">Detail Gear</p>
                <p className="text-[11px] text-white/70 leading-tight">We typically reply instantly</p>
              </div>
            </div>
            <div className="flex items-center gap-0.5">
              {hasInteracted && (
                <button
                  onClick={handleClearChat}
                  className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-white/15 active:bg-white/25 transition-colors"
                  title="Clear chat"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-white/15 active:bg-white/25 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 scrollbar-thin">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center px-6 gap-3 opacity-80">
                <div className="w-14 h-14 rounded-2xl bg-brand-navy/10 flex items-center justify-center">
                  <MessageCircle className="w-7 h-7 text-brand-navy/60" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-700">Hey there!</p>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    Got a question about our products or services? We're here to help.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 mt-2">
                  {['What products do you carry?', 'Business account info', 'Store hours'].map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="text-xs px-3.5 py-2 rounded-full border border-brand-navy/20 text-brand-navy/70 hover:bg-brand-navy/5 hover:border-brand-navy/30 active:bg-brand-navy/10 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-brand-navy text-white rounded-br-md'
                      : msg.error
                        ? 'bg-red-50 text-red-700 border border-red-200 rounded-bl-md'
                        : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-md'
                  }`}
                >
                  {msg.error && (
                    <div className="flex items-center gap-1.5 mb-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span className="text-[11px] font-medium">Error</span>
                    </div>
                  )}
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  {msg.error && (
                    <button
                      onClick={() => handleRetry(msg)}
                      className="text-[11px] mt-1.5 underline hover:no-underline opacity-80"
                    >
                      Try again
                    </button>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white shadow-sm border border-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
                  <div className="flex gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="shrink-0 px-4 py-3 border-t border-gray-200/60 bg-white/60 backdrop-blur-sm"
          >
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your message..."
                disabled={loading}
                className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:border-brand-navy/40 disabled:opacity-50 transition-colors"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="w-11 h-11 flex items-center justify-center rounded-xl bg-brand-navy text-white hover:bg-brand-navy-light active:bg-brand-navy-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      <button
        onClick={() => setOpen(!open)}
        className={`pointer-events-auto w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 ${
          open
            ? 'bg-gray-700 hover:bg-gray-800 text-white rotate-0'
            : 'bg-brand-navy hover:bg-brand-navy-light text-white'
        }`}
        aria-label={open ? 'Close chat' : 'Open chat'}
      >
        <div className="relative w-6 h-6">
          <MessageCircle
            className={`w-6 h-6 absolute inset-0 transition-all duration-300 ${
              open ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100'
            }`}
          />
          <X
            className={`w-6 h-6 absolute inset-0 transition-all duration-300 ${
              open ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-0'
            }`}
          />
        </div>
      </button>
    </div>
  );
}
