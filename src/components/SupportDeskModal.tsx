import React, { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  Globe,
  Inbox,
  Mail,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { db, handleFirestoreError, OperationType, SyncedUserAccount } from '../firebase';

interface SupportChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface TicketRecord {
  id: string;
  userId: string;
  userEmail: string;
  managerName: string;
  clubName: string;
  language: string;
  category: 'bug' | 'account' | 'gameplay' | 'billing' | 'other';
  summary: string;
  details: string;
  aiDiagnosis?: string;
  recipientEmail: string;
  deliveryStatus: 'logged' | 'emailed' | 'mailto_ready';
  status: 'open' | 'reviewing' | 'resolved';
  adminNote?: string;
}

interface SafetyReportRecord {
  id: string;
  incidentType: 'user_report' | 'auto_illegal_block' | 'repeat_offense_termination';
  reporterUid: string;
  reporterName: string;
  offenderUid: string;
  offenderName: string;
  chatId: string;
  category: string;
  details: string;
  stepsTakenSummary: string;
  status: 'open' | 'reviewing' | 'resolved';
  recipientEmail: string;
  adminNote?: string;
}

interface SupportDeskModalProps {
  open: boolean;
  account: SyncedUserAccount;
  clubName: string;
  onClose: () => void;
}

const DEVELOPER_EMAIL = 'devilz4thewin@gmail.com';

export const SupportDeskModal: React.FC<SupportDeskModalProps> = ({
  open,
  account,
  clubName,
  onClose,
}) => {
  const { langCode, language, setLanguage, allLanguages, t } = useLanguage();
  const [view, setView] = useState<'ai' | 'report' | 'tickets'>('ai');
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  // Escalation form state (auto-populated by AI when a bug is detected!)
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<'bug' | 'account' | 'gameplay' | 'billing' | 'other'>('bug');
  const [aiDiagnosis, setAiDiagnosis] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [escalationResult, setEscalationResult] = useState<{
    deliveryStatus: string;
    mailtoUrl: string;
  } | null>(null);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [safetyReports, setSafetyReports] = useState<SafetyReportRecord[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [lastTicketDoc, setLastTicketDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreTickets, setHasMoreTickets] = useState(false);
  const [ticketsIndexed, setTicketsIndexed] = useState(true);

  const loadTicketsPage = useCallback(
    async (append: boolean) => {
      if (!account.uid || account.uid === 'admin_test_local') return;
      const PAGE_SIZE = 15;
      const cursor = append ? lastTicketDoc : null;
      if (append && !cursor) return;

      setTicketsLoading(true);
      try {
        const buildQuery = (indexed: boolean) => {
          if (account.isAdmin) {
            return cursor
              ? query(
                  collection(db, 'supportTickets'),
                  orderBy('createdAt', 'desc'),
                  orderBy(documentId(), 'desc'),
                  startAfter(cursor),
                  limit(PAGE_SIZE)
                )
              : query(
                  collection(db, 'supportTickets'),
                  orderBy('createdAt', 'desc'),
                  orderBy(documentId(), 'desc'),
                  limit(PAGE_SIZE)
                );
          }
          if (indexed) {
            return cursor
              ? query(
                  collection(db, 'supportTickets'),
                  where('userId', '==', account.uid),
                  orderBy('createdAt', 'desc'),
                  orderBy(documentId(), 'desc'),
                  startAfter(cursor),
                  limit(PAGE_SIZE)
                )
              : query(
                  collection(db, 'supportTickets'),
                  where('userId', '==', account.uid),
                  orderBy('createdAt', 'desc'),
                  orderBy(documentId(), 'desc'),
                  limit(PAGE_SIZE)
                );
          }
          return query(
            collection(db, 'supportTickets'),
            where('userId', '==', account.uid),
            limit(PAGE_SIZE)
          );
        };

        let snap;
        try {
          snap = await getDocs(buildQuery(ticketsIndexed));
        } catch (idxErr: unknown) {
          const msg = idxErr instanceof Error ? idxErr.message : String(idxErr);
          const code = typeof idxErr === 'object' && idxErr && 'code' in idxErr ? String((idxErr as { code?: unknown }).code) : '';
          if (ticketsIndexed && !append && (code === 'failed-precondition' || msg.includes('index'))) {
            setTicketsIndexed(false);
            if (account.isAdmin) {
              snap = await getDocs(
                query(collection(db, 'supportTickets'), orderBy('createdAt', 'desc'), limit(PAGE_SIZE))
              );
            } else {
              snap = await getDocs(buildQuery(false));
            }
          } else {
            throw idxErr;
          }
        }

        const pageItems: TicketRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TicketRecord, 'id'>),
        }));

        setTickets((prev) => {
          if (!append) return pageItems;
          const seen = new Set(prev.map((t) => t.id));
          return [...prev, ...pageItems.filter((item) => !seen.has(item.id))];
        });
        setLastTicketDoc(snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null);
        setHasMoreTickets(snap.docs.length === PAGE_SIZE && (account.isAdmin || ticketsIndexed));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'supportTickets');
      } finally {
        setTicketsLoading(false);
      }
    },
    [account.uid, account.isAdmin, lastTicketDoc, ticketsIndexed]
  );

  const loadSafetyReports = useCallback(async () => {
    if (!account.isAdmin || !account.uid || account.uid === 'admin_test_local') return;
    try {
      const snap = await getDocs(
        query(collection(db, 'safetyReports'), orderBy('createdAt', 'desc'), limit(20))
      );
      setSafetyReports(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SafetyReportRecord, 'id'>),
        }))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'safetyReports');
    }
  }, [account.isAdmin, account.uid]);

  // Fetch tickets (and safety alerts for admin) on-demand ONLY when opening the Inbox tab
  useEffect(() => {
    if (!open || view !== 'tickets' || !account.uid || account.uid === 'admin_test_local') return;
    void loadTicketsPage(false);
    if (account.isAdmin) {
      void loadSafetyReports();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, view, account.uid, account.isAdmin]);

  const handleSendAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || thinking) return;

    const nextHistory: SupportChatMessage[] = [...messages, { role: 'user', text }];
    setMessages(nextHistory);
    setInput('');
    setThinking(true);

    try {
      const resp = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          languageCode: langCode,
          languageName: `${language.name} (${language.nativeName})`,
          clubName,
          history: messages.slice(-6),
        }),
      });
      const data = await resp.json();
      const replyText =
        typeof data.reply === 'string'
          ? data.reply
          : data.error || 'Support Desk could not respond right now.';

      setMessages((prev) => [...prev, { role: 'assistant', text: replyText }]);

      if (data.shouldEscalate) {
        if (data.suggestedSummary && !summary) setSummary(data.suggestedSummary);
        if (!details) setDetails(text);
        if (data.category) setCategory(data.category);
        if (data.diagnosis) setAiDiagnosis(data.diagnosis);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Connection interrupted. You can still share this issue directly with ${DEVELOPER_EMAIL} using the Report tab.`,
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (summary.trim().length < 3 || details.trim().length < 5 || submitting) return;

    setSubmitting(true);
    setEscalationResult(null);

    try {
      const cleanSummary = summary.trim();
      const cleanDetails = details.trim();
      let deliveryStatus: 'emailed' | 'mailto_ready' | 'logged' = 'logged';
      let mailtoUrl = `mailto:${DEVELOPER_EMAIL}?subject=${encodeURIComponent(
        `[Club Legacy Support] ${cleanSummary}`
      )}&body=${encodeURIComponent(cleanDetails)}`;

      // Try optional backend SMTP relay when server is present; never block Firestore save on static hosts (GitHub Pages)
      try {
        const resp = await fetch('/api/support/escalate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            summary: cleanSummary,
            details: cleanDetails,
            category,
            userEmail: account.email || 'no-email@clublegacy.app',
            managerName: account.displayName,
            clubName: clubName || 'No Club',
            language: `${language.name} (${langCode})`,
            aiDiagnosis,
          }),
        });
        const contentType = resp.headers.get('content-type') || '';
        if (resp.ok && contentType.includes('application/json')) {
          const data = await resp.json();
          deliveryStatus = data.deliveryStatus === 'emailed' ? 'emailed' : 'mailto_ready';
          if (typeof data.mailtoUrl === 'string' && data.mailtoUrl.startsWith('mailto:')) {
            mailtoUrl = data.mailtoUrl;
          }
        }
      } catch {
        // Static hosting (GitHub Pages / web game portals): fall back directly to Firestore Developer Inbox
      }

      // Save persistently to Firestore supportTickets when authenticated (shared with Developer Inbox!)
      if (account.uid !== 'admin_test_local') {
        await addDoc(collection(db, 'supportTickets'), {
          userId: account.uid,
          userEmail: (account.email || 'no-email@clublegacy.app').slice(0, 190),
          managerName: (account.displayName || 'Manager').slice(0, 75),
          clubName: (clubName || 'No Club').slice(0, 75),
          language: `${language.name} (${langCode})`.slice(0, 38),
          category,
          summary: cleanSummary.slice(0, 195),
          details: cleanDetails.slice(0, 2900),
          aiDiagnosis: aiDiagnosis.slice(0, 1400),
          recipientEmail: DEVELOPER_EMAIL,
          deliveryStatus,
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setEscalationResult({
        deliveryStatus,
        mailtoUrl,
      });
      setSummary('');
      setDetails('');
      setAiDiagnosis('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'supportTickets');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminStatusChange = async (ticketId: string, nextStatus: 'reviewing' | 'resolved') => {
    try {
      await updateDoc(doc(db, 'supportTickets', ticketId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setTickets((prev) =>
        prev.map((tk) => (tk.id === ticketId ? { ...tk, status: nextStatus } : tk))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticketId}`);
    }
  };

  const handleAdminDeleteTicket = async (ticketId: string) => {
    try {
      await deleteDoc(doc(db, 'supportTickets', ticketId));
      setTickets((prev) => prev.filter((tk) => tk.id !== ticketId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `supportTickets/${ticketId}`);
    }
  };

  const handleSafetyStatusChange = async (
    reportId: string,
    nextStatus: 'reviewing' | 'resolved'
  ) => {
    try {
      await updateDoc(doc(db, 'safetyReports', reportId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setSafetyReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: nextStatus } : r))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `safetyReports/${reportId}`);
    }
  };

  const handleAdminDeleteSafetyReport = async (reportId: string) => {
    try {
      await deleteDoc(doc(db, 'safetyReports', reportId));
      setSafetyReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `safetyReports/${reportId}`);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.supportTitle}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden"
    >
      <div className="w-full max-w-3xl h-full max-h-[620px] rounded-xl border border-slate-800 bg-[#131B24] shadow-2xl flex flex-col overflow-hidden">
        {/* Header with 30-Language Selector */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-xl font-bold text-white leading-none truncate">
                {t.supportTitle}
              </h3>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">{t.supportSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className="flex items-center gap-1.5 text-xs">
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <select
                aria-label="Support language"
                value={langCode}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-[#0B1117] border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 max-w-[140px]"
              >
                {allLanguages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.flag} {l.nativeName}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onClose}
              aria-label="Exit Support Desk"
              className="px-2.5 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="px-4 py-2 border-b border-slate-800 bg-[#0E151D] flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setView('ai')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              view === 'ai' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Live Support ({language.nativeName})</span>
          </button>
          <button
            type="button"
            onClick={() => setView('report')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              view === 'report' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{t.escalateTitle}</span>
          </button>
          <button
            type="button"
            onClick={() => setView('tickets')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              view === 'tickets' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>
              {account.isAdmin
                ? `Developer Inbox (${tickets.length + safetyReports.length})`
                : `My Reports (${tickets.length})`}
            </span>
          </button>
        </div>

        {/* View 1: Multilingual AI Support Chat */}
        {view === 'ai' && (
          <div className="flex-1 min-h-0 flex flex-col bg-[#0B1117]">
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="rounded-xl border border-slate-800 bg-[#131B24] p-4 space-y-2">
                  <div className="text-sm font-semibold text-white">
                    {language.flag} {t.supportTitle} — {language.nativeName}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Ask anything about Club Legacy in any of our 30 supported languages. If you encounter a bug or account problem, our Support Desk will help diagnose it and share a report directly to{' '}
                    <strong className="text-emerald-400">{DEVELOPER_EMAIL}</strong>.
                  </p>
                </div>
              )}

              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[84%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-emerald-500 text-slate-950 font-medium'
                        : 'bg-[#16202C] border border-slate-800 text-slate-100'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {thinking && (
                <div className="text-xs font-mono text-emerald-400 animate-pulse">
                  Support Desk is replying in {language.nativeName}...
                </div>
              )}

              {summary && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2 min-w-0">
                    <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-100">
                      Issue drafted for <strong>{DEVELOPER_EMAIL}</strong>: &ldquo;{summary}&rdquo;
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('report')}
                    className="px-3 py-1.5 rounded-md bg-amber-400 text-slate-950 text-xs font-semibold shrink-0 hover:bg-amber-300"
                  >
                    {t.escalateBtn}
                  </button>
                </div>
              )}
            </div>

            <form
              onSubmit={handleSendAi}
              className="p-3 border-t border-slate-800 bg-[#0E151D] flex gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.supportInputPlaceholder}
                maxLength={1200}
                className="flex-1 px-3 py-2 rounded-lg bg-[#0B1117] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={thinking || !input.trim()}
                className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-semibold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t.send}</span>
              </button>
            </form>
          </div>
        )}

        {/* View 2: Escalate Problem Directly to Developer Email (devilz4thewin@gmail.com) */}
        {view === 'report' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#0B1117]">
            <form onSubmit={handleEscalateSubmit} className="max-w-xl mx-auto space-y-3">
              <div className="rounded-lg border border-slate-800 bg-[#131B24] p-3 text-xs text-slate-300 flex items-center justify-between gap-2">
                <span>
                  Direct Developer Recipient:{' '}
                  <strong className="text-emerald-400">{DEVELOPER_EMAIL}</strong>
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {language.flag} {language.nativeName}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Issue Summary
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={190}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Short description of the problem..."
                    className="w-full px-3 py-2 rounded-lg bg-[#131B24] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as 'bug' | 'account' | 'gameplay' | 'billing' | 'other')
                    }
                    className="w-full px-2.5 py-2 rounded-lg bg-[#131B24] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="bug">Bug / Crash</option>
                    <option value="account">Account / Login</option>
                    <option value="gameplay">Match / Gameplay</option>
                    <option value="billing">Rewards / Video</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Detailed Description
                </label>
                <textarea
                  required
                  minLength={5}
                  maxLength={2800}
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Describe what happened and how to reproduce it..."
                  className="w-full px-3 py-2 rounded-lg bg-[#131B24] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {aiDiagnosis && (
                <div className="rounded-lg border border-slate-800 bg-[#131B24] p-2.5 text-[11px] text-slate-400">
                  <strong className="text-emerald-400">Support Summary:</strong> {aiDiagnosis}
                </div>
              )}

              {escalationResult && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {escalationResult.deliveryStatus === 'emailed'
                        ? `Report emailed directly to ${DEVELOPER_EMAIL} and saved to Support Inbox!`
                        : `Report logged to Developer Support Inbox (${DEVELOPER_EMAIL})!`}
                    </span>
                  </div>
                  <a
                    href={escalationResult.mailtoUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>
                      {t.openEmailApp} ({DEVELOPER_EMAIL})
                    </span>
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-bold transition-colors"
              >
                {submitting ? 'Sending...' : `${t.escalateBtn} (${DEVELOPER_EMAIL})`}
              </button>
            </form>
          </div>
        )}

        {/* View 3: Submitted Tickets (Admin devilz4thewin@gmail.com sees ALL players' issues!) */}
        {view === 'tickets' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#0B1117] space-y-2.5">
            {ticketsLoading && tickets.length === 0 ? (
              <div className="text-center py-10 text-xs font-mono text-slate-400">
                Loading support tickets...
              </div>
            ) : tickets.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-500">
                No escalated issues yet.
              </div>
            ) : (
              <>
                {tickets.map((tk) => (
                  <div
                    key={tk.id}
                    className="rounded-xl border border-slate-800 bg-[#131B24] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-white">{tk.summary}</div>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase ${
                          tk.status === 'resolved'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : tk.status === 'reviewing'
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {tk.status}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {tk.managerName} ({tk.userEmail}) · {tk.clubName} · {tk.language} ·{' '}
                      {tk.category.toUpperCase()}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{tk.details}</p>
                    {tk.aiDiagnosis && (
                      <p className="text-[11px] text-emerald-400/90">Support: {tk.aiDiagnosis}</p>
                    )}

                    {account.isAdmin && (
                      <div className="pt-1.5 flex items-center gap-2 flex-wrap">
                        {tk.status === 'open' && (
                          <button
                            type="button"
                            onClick={() => handleAdminStatusChange(tk.id, 'reviewing')}
                            className="px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 text-[11px] font-semibold hover:bg-sky-500/30"
                          >
                            Mark Reviewing
                          </button>
                        )}
                        {tk.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => handleAdminStatusChange(tk.id, 'resolved')}
                            className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold hover:bg-emerald-500/30"
                          >
                            Mark Resolved
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAdminDeleteTicket(tk.id)}
                          className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-300 text-[11px] font-semibold hover:bg-rose-500/25"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {hasMoreTickets && (
                  <div className="pt-1 flex justify-center">
                    <button
                      type="button"
                      disabled={ticketsLoading}
                      onClick={() => void loadTicketsPage(true)}
                      className="px-4 py-1.5 rounded-lg border border-slate-700 bg-[#131B24] hover:bg-slate-800 text-xs font-semibold text-slate-200 disabled:opacity-50 transition-colors"
                    >
                      {ticketsLoading ? 'Loading...' : 'Load More Tickets'}
                    </button>
                  </div>
                )}
              </>
            )}

            {account.isAdmin && (
              <div className="pt-4 mt-4 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-rose-400 font-bold">
                    Safety & Chat Violation Reports ({safetyReports.length})
                  </span>
                </div>
                {safetyReports.length === 0 ? (
                  <div className="text-center py-4 text-xs text-slate-500">
                    No safety alerts logged.
                  </div>
                ) : (
                  safetyReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-xl border border-rose-500/25 bg-[#131B24] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-rose-200">
                          [{rep.incidentType}] {rep.category} — {rep.offenderName}
                        </div>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase ${
                            rep.status === 'resolved'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : rep.status === 'reviewing'
                              ? 'bg-sky-500/15 text-sky-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {rep.status}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Reporter: {rep.reporterName} · Offender UID: {rep.offenderUid}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {rep.details}
                      </p>
                      <div className="pt-1.5 flex items-center gap-2 flex-wrap">
                        {rep.status === 'open' && (
                          <button
                            type="button"
                            onClick={() => handleSafetyStatusChange(rep.id, 'reviewing')}
                            className="px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 text-[11px] font-semibold hover:bg-sky-500/30"
                          >
                            Mark Reviewing
                          </button>
                        )}
                        {rep.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() => handleSafetyStatusChange(rep.id, 'resolved')}
                            className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold hover:bg-emerald-500/30"
                          >
                            Mark Resolved
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAdminDeleteSafetyReport(rep.id)}
                          className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-300 text-[11px] font-semibold hover:bg-rose-500/25"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        <div className="px-5 py-2.5 border-t border-slate-800 bg-[#0B1117]/90 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>Developer Contact: devilz4thewin@gmail.com</span>
          <a
            href={`${import.meta.env.BASE_URL}privacy-policy.html`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400 hover:text-emerald-300 underline font-semibold"
          >
            Privacy Policy
          </a>
        </div>
      </div>
    </div>
  );
};
