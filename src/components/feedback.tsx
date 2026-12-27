'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { Button, Dialog } from './ui';

type Tone = 'success' | 'error' | 'info';
type Notice = { id: number; message: string; tone: Tone };
type ConfirmOptions = { title: string; message: string; confirmLabel?: string; cancelLabel?: string; destructive?: boolean };
type Feedback = { confirm: (options: ConfirmOptions) => Promise<boolean>; notify: (message: string, tone?: Tone) => void };
const FeedbackContext = createContext<Feedback | null>(null);
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function useFeedback() { const value = useContext(FeedbackContext); if (!value) throw new Error('FeedbackProvider is required'); return value; }

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const mounted = useSyncExternalStore(subscribe, clientReady, serverReady);
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const nextId = useRef(0);
  const pending = useRef<((result: boolean) => void) | null>(null);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const remove = useCallback((id: number) => { const timer = timers.current.get(id); if (timer) clearTimeout(timer); timers.current.delete(id); setNotices((items) => items.filter((item) => item.id !== id)); }, []);
  const notify = useCallback((message: string, tone: Tone = 'success') => { const id = ++nextId.current; setNotices((items) => [...items, { id, message, tone }]); timers.current.set(id, setTimeout(() => remove(id), tone === 'error' ? 10000 : 6000)); }, [remove]);
  const confirm = useCallback((options: ConfirmOptions) => { if (pending.current) return Promise.resolve(false); return new Promise<boolean>((resolve) => { pending.current = resolve; setDialog(options); }); }, []);
  const finish = useCallback((result: boolean) => { const resolve = pending.current; pending.current = null; setDialog(null); resolve?.(result); }, []);
  useEffect(() => { const activeTimers = timers.current; return () => { activeTimers.forEach(clearTimeout); activeTimers.clear(); pending.current?.(false); pending.current = null; }; }, []);
  return <FeedbackContext.Provider value={{ confirm, notify }}>{children}{mounted && createPortal(<><Dialog open={dialog !== null} title={dialog?.title ?? 'Confirm'} onClose={() => finish(false)}><p className="text-sm leading-6 text-slate-600">{dialog?.message}</p><div className="mt-6 flex flex-wrap justify-end gap-3"><Button type="button" variant="secondary" onClick={() => finish(false)}>{dialog?.cancelLabel ?? 'Cancel'}</Button><Button type="button" variant={dialog?.destructive ? 'danger' : 'primary'} onClick={() => finish(true)}>{dialog?.confirmLabel ?? 'Confirm'}</Button></div></Dialog><div aria-label="Notifications" className="pointer-events-none fixed bottom-4 right-4 z-[70] flex max-h-[70vh] w-[min(24rem,calc(100vw-2rem))] flex-col-reverse gap-2 overflow-y-auto p-1 print:hidden">{notices.map((item) => <div key={item.id} role={item.tone === 'error' ? 'alert' : 'status'} className={`pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-white shadow-xl ${item.tone === 'error' ? 'bg-red-700' : item.tone === 'info' ? 'bg-slate-700' : 'bg-emerald-700'}`}>{item.tone === 'error' ? <AlertCircle size={18} aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}<span className="min-w-0 flex-1 break-words">{item.message}</span><button type="button" aria-label="Dismiss notification" onClick={() => remove(item.id)}><X size={17} /></button></div>)}</div></>, document.body)}</FeedbackContext.Provider>;
}
