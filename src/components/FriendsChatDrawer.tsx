import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Ban,
  Check,
  Copy,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  db,
  handleFirestoreError,
  makePairId,
  OperationType,
  SyncedUserAccount,
} from '../firebase';
import { validateCleanText } from '../utils/contentFilter';

interface FriendRequestDoc {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  toName: string;
  fromClub: string;
  toClub: string;
  status: 'pending' | 'accepted' | 'declined';
}

interface UserBlockDoc {
  id: string;
  pairId: string;
  blockerUid: string;
  blockedUid: string;
  blockedName: string;
}

interface ChatMessageDoc {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt?: { toDate?: () => Date } | null;
}

interface FriendsChatDrawerProps {
  open: boolean;
  account: SyncedUserAccount;
  currentClubName: string;
  onClose: () => void;
  onUnreadCountChange?: (count: number) => void;
  onBlockedUidsChange?: (uids: Set<string>) => void;
}

export const FriendsChatDrawer: React.FC<FriendsChatDrawerProps> = ({
  open,
  account,
  currentClubName,
  onClose,
  onUnreadCountChange,
  onBlockedUidsChange,
}) => {
  const { t } = useLanguage();
  const [incomingReqs, setIncomingReqs] = useState<FriendRequestDoc[]>([]);
  const [outgoingReqs, setOutgoingReqs] = useState<FriendRequestDoc[]>([]);
  const [blocksByMe, setBlocksByMe] = useState<UserBlockDoc[]>([]);
  const [blocksAgainstMe, setBlocksAgainstMe] = useState<UserBlockDoc[]>([]);

  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [addFeedback, setAddFeedback] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [adding, setAdding] = useState(false);

  const [activeFriendUid, setActiveFriendUid] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageDoc[]>([]);
  const [draftText, setDraftText] = useState('');
  const [chatError, setChatError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const [pendingBlockTarget, setPendingBlockTarget] = useState<{
    uid: string;
    name: string;
    pairId: string;
  } | null>(null);
  const [blockingBusy, setBlockingBusy] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  // Real-time listeners for friend requests AND bidirectional userBlocks
  useEffect(() => {
    const uid = account.uid;
    if (!uid) return;

    const qIn = query(collection(db, 'friendRequests'), where('toUid', '==', uid), limit(50));
    const qOut = query(collection(db, 'friendRequests'), where('fromUid', '==', uid), limit(50));
    const qBlockOut = query(collection(db, 'userBlocks'), where('blockerUid', '==', uid), limit(50));
    const qBlockIn = query(collection(db, 'userBlocks'), where('blockedUid', '==', uid), limit(50));

    const unsubIn = onSnapshot(
      qIn,
      (snap) => {
        setIncomingReqs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests')
    );

    const unsubOut = onSnapshot(
      qOut,
      (snap) => {
        setOutgoingReqs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests')
    );

    const unsubBlockOut = onSnapshot(
      qBlockOut,
      (snap) => {
        setBlocksByMe(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserBlockDoc, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'userBlocks')
    );

    const unsubBlockIn = onSnapshot(
      qBlockIn,
      (snap) => {
        setBlocksAgainstMe(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserBlockDoc, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'userBlocks')
    );

    return () => {
      unsubIn();
      unsubOut();
      unsubBlockOut();
      unsubBlockIn();
    };
  }, [account.uid]);

  const allBlockedUids = useMemo(() => {
    const set = new Set<string>();
    for (const b of blocksByMe) set.add(b.blockedUid);
    for (const b of blocksAgainstMe) set.add(b.blockerUid);
    return set;
  }, [blocksByMe, blocksAgainstMe]);

  useEffect(() => {
    onBlockedUidsChange?.(allBlockedUids);
  }, [allBlockedUids, onBlockedUidsChange]);

  const pendingIncoming = useMemo(
    () => incomingReqs.filter((r) => r.status === 'pending' && !allBlockedUids.has(r.fromUid)),
    [incomingReqs, allBlockedUids]
  );

  const pendingOutgoing = useMemo(
    () => outgoingReqs.filter((r) => r.status === 'pending' && !allBlockedUids.has(r.toUid)),
    [outgoingReqs, allBlockedUids]
  );

  const friends = useMemo(() => {
    const map = new Map<string, { pairId: string; uid: string; name: string; club: string }>();
    for (const r of [...incomingReqs, ...outgoingReqs]) {
      if (r.status !== 'accepted') continue;
      const isMeSender = r.fromUid === account.uid;
      const peerUid = isMeSender ? r.toUid : r.fromUid;
      if (allBlockedUids.has(peerUid)) continue;
      map.set(peerUid, {
        pairId: r.id,
        uid: peerUid,
        name: isMeSender ? r.toName : r.fromName,
        club: isMeSender ? r.toClub : r.fromClub,
      });
    }
    return Array.from(map.values());
  }, [incomingReqs, outgoingReqs, account.uid, allBlockedUids]);

  useEffect(() => {
    onUnreadCountChange?.(pendingIncoming.length);
  }, [pendingIncoming.length, onUnreadCountChange]);

  const activeFriend = useMemo(
    () => friends.find((f) => f.uid === activeFriendUid) ?? null,
    [friends, activeFriendUid]
  );

  // Clear active chat immediately if peer becomes blocked
  useEffect(() => {
    if (activeFriendUid && allBlockedUids.has(activeFriendUid)) {
      setActiveFriendUid(null);
      setMessages([]);
    }
  }, [activeFriendUid, allBlockedUids]);

  // Real-time chat messages listener for selected friend
  useEffect(() => {
    if (!open || !activeFriend) {
      setMessages([]);
      return;
    }

    const chatId = activeFriend.pairId;
    const chatRef = doc(db, 'chats', chatId);
    let unsubMessages: (() => void) | null = null;
    let cancelled = false;

    const initAndSubscribe = async () => {
      try {
        const snap = await getDoc(chatRef);
        if (!snap.exists()) {
          const [pA, pB] =
            account.uid < activeFriend.uid
              ? [account.uid, activeFriend.uid]
              : [activeFriend.uid, account.uid];
          const [nameA, nameB] =
            account.uid < activeFriend.uid
              ? [account.displayName, activeFriend.name]
              : [activeFriend.name, account.displayName];

          await setDoc(chatRef, {
            participantA: pA,
            participantB: pB,
            participantAName: nameA,
            participantBName: nameB,
            lastMessageText: '',
            lastSenderUid: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (cancelled) return;

        const msgQuery = query(
          collection(db, 'chats', chatId, 'messages'),
          orderBy('createdAt', 'asc'),
          limit(50)
        );

        unsubMessages = onSnapshot(
          msgQuery,
          (msgSnap) => {
            setMessages(
              msgSnap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<ChatMessageDoc, 'id'>),
              }))
            );
            window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `chats/${chatId}/messages`)
        );
      } catch (err) {
        console.error('Chat init error:', err);
      }
    };

    void initAndSubscribe();

    return () => {
      cancelled = true;
      unsubMessages?.();
    };
  }, [open, activeFriend, account.uid, account.displayName]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(account.friendCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddFeedback(null);
    const cleanCode = friendCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanCode.length < 6) {
      setAddFeedback({ kind: 'err', msg: 'Enter a valid Friend Code (e.g. CL8A2F1B).' });
      return;
    }
    if (cleanCode === account.friendCode) {
      setAddFeedback({ kind: 'err', msg: 'That is your own Friend Code!' });
      return;
    }

    setAdding(true);
    try {
      const codeSnap = await getDoc(doc(db, 'friendCodes', cleanCode));
      if (!codeSnap.exists()) {
        setAddFeedback({ kind: 'err', msg: `No manager found with code ${cleanCode}.` });
        return;
      }

      const target = codeSnap.data() as { uid: string; displayName: string; clubName: string };
      if (target.uid === account.uid) {
        setAddFeedback({ kind: 'err', msg: 'Cannot add yourself.' });
        return;
      }

      if (allBlockedUids.has(target.uid)) {
        setAddFeedback({
          kind: 'err',
          msg: 'Communication with this user is blocked. Unblock them first to reconnect.',
        });
        return;
      }

      const pairId = makePairId(account.uid, target.uid);
      const reqRef = doc(db, 'friendRequests', pairId);
      const existingSnap = await getDoc(reqRef);

      if (existingSnap.exists()) {
        const st = existingSnap.data().status;
        if (st === 'accepted') {
          setAddFeedback({ kind: 'ok', msg: `${target.displayName} is already on your friend list.` });
          return;
        }
        if (st === 'pending') {
          setAddFeedback({ kind: 'ok', msg: `A friend request with ${target.displayName} is already pending.` });
          return;
        }
        await deleteDoc(reqRef);
      }

      await setDoc(reqRef, {
        fromUid: account.uid,
        toUid: target.uid,
        fromName: account.displayName.slice(0, 75),
        toName: (target.displayName || 'Manager').slice(0, 75),
        fromClub: (currentClubName || 'Club Legacy').slice(0, 75),
        toClub: (target.clubName || 'Club Legacy').slice(0, 75),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setFriendCodeInput('');
      setAddFeedback({ kind: 'ok', msg: `Friend request sent to ${target.displayName}!` });
    } catch (err) {
      setAddFeedback({
        kind: 'err',
        msg: 'Unable to send request — this manager may have blocked communication.',
      });
      console.warn('Add friend error:', err);
    } finally {
      setAdding(false);
    }
  };

  const handleRespondRequest = async (req: FriendRequestDoc, accept: boolean) => {
    try {
      const reqRef = doc(db, 'friendRequests', req.id);
      await updateDoc(reqRef, {
        status: accept ? 'accepted' : 'declined',
        toName: account.displayName.slice(0, 75),
        toClub: (currentClubName || 'Club Legacy').slice(0, 75),
        updatedAt: serverTimestamp(),
      });
      if (accept) {
        setActiveFriendUid(req.fromUid);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `friendRequests/${req.id}`);
    }
  };

  const handleRemoveFriend = async (pairId: string, peerUid: string) => {
    try {
      await deleteDoc(doc(db, 'friendRequests', pairId));
      if (activeFriendUid === peerUid) {
        setActiveFriendUid(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `friendRequests/${pairId}`);
    }
  };

  const handleConfirmBlockUser = async () => {
    if (!pendingBlockTarget || blockingBusy) return;
    setBlockingBusy(true);
    const { uid: targetUid, name: targetName, pairId } = pendingBlockTarget;
    try {
      await setDoc(doc(db, 'userBlocks', pairId), {
        pairId,
        blockerUid: account.uid,
        blockedUid: targetUid,
        blockedName: targetName.slice(0, 75) || 'Manager',
        createdAt: serverTimestamp(),
      });
      // Sever active friendship / pending request immediately
      await deleteDoc(doc(db, 'friendRequests', pairId)).catch(() => {});
      if (activeFriendUid === targetUid) {
        setActiveFriendUid(null);
        setMessages([]);
      }
      setAddFeedback({
        kind: 'ok',
        msg: `${targetName} has been blocked. All direct communication is disabled.`,
      });
      setPendingBlockTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `userBlocks/${pairId}`);
    } finally {
      setBlockingBusy(false);
    }
  };

  const handleUnblockUser = async (block: UserBlockDoc) => {
    try {
      await deleteDoc(doc(db, 'userBlocks', block.id));
      setAddFeedback({
        kind: 'ok',
        msg: `${block.blockedName} has been unblocked.`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `userBlocks/${block.id}`);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setChatError(null);
    const trimmed = draftText.trim();
    if (!trimmed || !activeFriend || sending) return;

    if (allBlockedUids.has(activeFriend.uid)) {
      setChatError('Communication is blocked with this user.');
      return;
    }

    // Strict profanity & griefer language filter
    const check = validateCleanText(trimmed, 'Message');
    if (!check.ok) {
      setChatError(check.error ?? 'Prohibited profanity or toxic/griefer language is not allowed.');
      return;
    }

    setSending(true);
    const chatId = activeFriend.pairId;
    try {
      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        senderUid: account.uid,
        senderName: account.displayName.slice(0, 75),
        text: trimmed.slice(0, 580),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'chats', chatId), {
        lastMessageText: trimmed.slice(0, 480),
        lastSenderUid: account.uid,
        updatedAt: serverTimestamp(),
      });
      setDraftText('');
    } catch (err) {
      setChatError('Message blocked — communication may be restricted with this manager.');
      handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}/messages`);
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.friendsTitle}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="w-full max-w-4xl h-[92%] max-h-[640px] rounded-2xl border-2 border-[#0088FF]/55 bg-[#0A1326] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[#1B2D52] bg-gradient-to-r from-[#0E1C3D] to-[#1D0C17] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-[#38BDF8]" />
            <div>
              <h3 className="font-display text-xl font-bold text-white leading-none">
                {t.friendsTitle}
              </h3>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                {t.myFriendCode}: <strong className="text-[#38BDF8]">{account.friendCode}</strong> · Fair-Play Chat Filter Active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-2.5 py-1.5 rounded-lg border border-[#1B2D52] bg-[#060B16] text-xs font-mono text-slate-200 hover:border-[#0088FF] transition-colors flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#38BDF8]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : account.friendCode}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close friends chat"
              className="p-1.5 rounded-lg border border-[#1B2D52] text-slate-300 hover:text-white hover:bg-[#1B2D52] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline Block Confirmation Banner */}
        {pendingBlockTarget && (
          <div className="px-4 py-2.5 bg-[#240B14] border-b border-[#FF2800]/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-200">
              <ShieldAlert className="w-4 h-4 text-[#FF5733] shrink-0" />
              <span>
                Block <strong className="text-white">{pendingBlockTarget.name}</strong>? They will be removed from your friends and neither of you can send requests or messages.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={blockingBusy}
                onClick={() => setPendingBlockTarget(null)}
                className="px-2.5 py-1 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={blockingBusy}
                onClick={handleConfirmBlockUser}
                className="px-3 py-1 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white text-xs font-bold flex items-center gap-1"
              >
                <Ban className="w-3 h-3" />
                <span>{blockingBusy ? 'Blocking...' : 'Confirm Block'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Body: Left Friends List + Right Real-Time Chat */}
        <div className="flex-1 min-h-0 grid grid-cols-12">
          {/* Left Rail: Add Friend + Requests + Friends + Blocked Users */}
          <div className="col-span-5 sm:col-span-4 border-r border-[#1B2D52] bg-[#081020] flex flex-col min-h-0">
            {/* Add by Friend Code */}
            <form onSubmit={handleAddFriend} className="p-3 border-b border-[#1B2D52] space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={friendCodeInput}
                  onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                  placeholder={t.addFriendPlaceholder}
                  maxLength={16}
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#060B16] border border-[#1B2D52] text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0088FF]"
                />
                <button
                  type="submit"
                  disabled={adding}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] text-white text-xs font-semibold transition-colors flex items-center gap-1 shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{t.addFriendBtn}</span>
                </button>
              </div>
              {addFeedback && (
                <div
                  className={`text-[11px] leading-snug ${
                    addFeedback.kind === 'ok' ? 'text-[#38BDF8]' : 'text-[#FF7A63]'
                  }`}
                >
                  {addFeedback.msg}
                </div>
              )}
            </form>

            {/* Scrollable Requests + Friend Roster + Blocked List */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-3">
              {pendingIncoming.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400 px-1">
                    {t.pendingRequests} ({pendingIncoming.length})
                  </div>
                  {pendingIncoming.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 space-y-1.5"
                    >
                      <div className="text-xs font-semibold text-white truncate">{req.fromName}</div>
                      <div className="text-[10px] text-slate-300 truncate">{req.fromClub}</div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req, true)}
                          className="flex-1 py-1 rounded bg-[#0088FF] text-white text-[11px] font-semibold hover:bg-[#1A9BFF]"
                        >
                          {t.accept}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req, false)}
                          className="flex-1 py-1 rounded border border-slate-700 text-slate-300 text-[11px] hover:bg-slate-800"
                        >
                          {t.decline}
                        </button>
                        <button
                          type="button"
                          title={`Block ${req.fromName}`}
                          onClick={() =>
                            setPendingBlockTarget({
                              uid: req.fromUid,
                              name: req.fromName,
                              pairId: req.id,
                            })
                          }
                          className="px-2 py-1 rounded border border-[#FF2800]/50 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800] hover:text-white transition-colors"
                        >
                          <Ban className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {pendingOutgoing.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-1">
                    Sent ({pendingOutgoing.length})
                  </div>
                  {pendingOutgoing.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-lg border border-[#1B2D52] bg-[#060B16] px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-slate-200 truncate">{req.toName}</div>
                        <div className="text-[10px] text-slate-500">Pending...</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFriend(req.id, req.toUid)}
                        className="text-[10px] text-slate-400 hover:text-[#FF5733]"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1">
                  {t.friendsList} ({friends.length})
                </div>
                {friends.length === 0 ? (
                  <p className="text-xs text-slate-500 px-1 py-2 leading-relaxed">
                    {t.noFriendsYet}
                  </p>
                ) : (
                  friends.map((fr) => {
                    const selected = activeFriend?.uid === fr.uid;
                    return (
                      <div
                        key={fr.uid}
                        className={`rounded-lg border transition-colors flex items-center justify-between gap-1 ${
                          selected
                            ? 'border-[#0088FF] bg-[#0088FF]/18'
                            : 'border-[#1B2D52] bg-[#060B16] hover:border-[#0088FF]/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFriendUid(fr.uid);
                            setChatError(null);
                          }}
                          className="flex-1 min-w-0 text-left px-2.5 py-2 flex items-center gap-2"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#0D1A35] border border-[#0088FF]/40 flex items-center justify-center text-xs font-bold text-[#38BDF8] shrink-0">
                            {fr.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{fr.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{fr.club}</div>
                          </div>
                        </button>
                        <div className="flex items-center gap-0.5 pr-1 shrink-0">
                          <button
                            type="button"
                            title="Block user (zero communication)"
                            onClick={() =>
                              setPendingBlockTarget({
                                uid: fr.uid,
                                name: fr.name,
                                pairId: fr.pairId,
                              })
                            }
                            className="p-1.5 text-slate-500 hover:text-[#FF2800] transition-colors"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Remove friend"
                            onClick={() => handleRemoveFriend(fr.pairId, fr.uid)}
                            className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Blocked Users Management */}
              {blocksByMe.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[#1B2D52]">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#FF7A63] px-1 flex items-center gap-1">
                    <Ban className="w-3 h-3" />
                    <span>Blocked Users ({blocksByMe.length})</span>
                  </div>
                  {blocksByMe.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-lg border border-[#FF2800]/30 bg-[#1B0B14] px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs text-slate-200 truncate">{b.blockedName}</span>
                      <button
                        type="button"
                        onClick={() => handleUnblockUser(b)}
                        className="px-2 py-0.5 rounded bg-[#142340] hover:bg-[#0088FF] text-[10px] font-semibold text-white transition-colors shrink-0"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Real-Time Direct Messages */}
          <div className="col-span-7 sm:col-span-8 flex flex-col min-h-0 bg-[#060B16]">
            {activeFriend ? (
              <>
                <div className="px-4 py-2.5 border-b border-[#1B2D52] bg-[#0B1428] flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCheck className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white leading-tight truncate">
                        {activeFriend.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{activeFriend.club}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono text-[#38BDF8] hidden sm:inline">
                      CLEAN CHAT
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingBlockTarget({
                          uid: activeFriend.uid,
                          name: activeFriend.name,
                          pairId: activeFriend.pairId,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800] text-[#FF7A63] hover:text-white text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
                    >
                      <Ban className="w-3 h-3" />
                      <span>Block User</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 gap-2">
                      <MessageSquare className="w-7 h-7 text-slate-700" />
                      <p className="text-xs">Say hello to {activeFriend.name}!</p>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const mine = m.senderUid === account.uid;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                              mine
                                ? 'bg-[#0088FF] text-white font-medium'
                                : 'bg-[#0E1A33] border border-[#1B2D52] text-slate-100'
                            }`}
                          >
                            {m.text}
                          </div>
                          <span className="text-[10px] text-slate-500 mt-0.5 px-1">
                            {mine ? 'You' : m.senderName}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={endRef} />
                </div>

                <div className="p-3 border-t border-[#1B2D52] bg-[#0A1326] space-y-1.5 shrink-0">
                  {chatError && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-[#FF2800]/15 border border-[#FF2800]/45 text-[11px] text-[#FF7A63] flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>{chatError}</span>
                    </div>
                  )}
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={draftText}
                      onChange={(e) => {
                        setDraftText(e.target.value);
                        if (chatError) setChatError(null);
                      }}
                      placeholder={t.sendMessagePlaceholder}
                      maxLength={580}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#060B16] border border-[#1B2D52] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#0088FF]"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draftText.trim()}
                      className="px-3.5 py-2 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{t.send}</span>
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2.5">
                <ShieldCheck className="w-9 h-9 text-[#0088FF]/60" />
                <div className="text-sm font-semibold text-slate-200">{t.friendsTitle}</div>
                <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                  {t.noFriendsYet} Profanity and griefer language are automatically blocked, and you can block any user to cut off all communication.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
