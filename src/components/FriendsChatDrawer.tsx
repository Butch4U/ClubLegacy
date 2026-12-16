import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  Copy,
  Flag,
  Gift,
  Lock,
  MessageSquare,
  Send,
  Settings2,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  db,
  FriendRequestPolicy,
  makePairId,
  SyncedUserAccount,
  updateFriendRequestPolicy,
} from '../firebase';
import { useLanguage } from '../contexts/LanguageContext';
import {
  inspectIncomingChatMessage,
  moderateChatMessage,
} from '../utils/contentFilter';
import { decryptChatMessage, encryptChatMessage } from '../utils/cryptoVault';
import {
  enforceIllegalChatViolation,
  SAFETY_REPORT_REASONS,
  SafetyReportReason,
  submitUserSafetyReport,
} from '../services/safetyModeration';
import {
  buildInviteLink,
  REFERRAL_MILESTONES,
  REFERRAL_WELCOME_BONUS,
  ReferralRecord,
} from '../services/referrals';

const PROFANITY_PREF_KEY = 'club_legacy_profanity_filter_v1';

export type FriendsDrawerTab = 'friends' | 'requests' | 'invite' | 'safety' | 'chat';

interface FriendsChatDrawerProps {
  open: boolean;
  initialTab?: FriendsDrawerTab;
  account: SyncedUserAccount | null;
  isGuestMode?: boolean;
  currentClubName: string;
  referrals: ReferralRecord[];
  claimedReferralBonusIds: string[];
  hasRedeemedReferral: boolean;
  onClose: () => void;
  onPromptSignIn?: () => void;
  onUnreadCountChange?: (count: number) => void;
  onBlockedUidsChange?: (blocked: Set<string>) => void;
  onPolicyChanged?: (policy: FriendRequestPolicy) => void;
  onRedeemReferralCode?: (code: string) => Promise<{ ok: boolean; message: string }>;
  onClaimReferralMilestone?: (
    bonusKey: string,
    cash: number,
    boostShots: number,
    label: string
  ) => void;
  onAccountTerminated?: () => void;
}

interface FriendRequestDoc {
  id: string;
  fromUid: string;
  fromName: string;
  fromClub: string;
  toUid: string;
  toName: string;
  toClub: string;
  status: 'pending' | 'accepted' | 'declined';
  viaCode?: boolean;
}

interface ChatMessageDoc {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt?: Timestamp | null;
}

interface UserBlockDoc {
  id: string;
  pairId: string;
  blockerUid: string;
  blockedUid: string;
  blockedName: string;
}

function formatMoneyShort(amount: number): string {
  if (amount >= 1_000_000) return `€${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}M`;
  return `€${Math.round(amount / 1000)}K`;
}

export const FriendsChatDrawer: React.FC<FriendsChatDrawerProps> = ({
  open,
  initialTab,
  account,
  isGuestMode = false,
  currentClubName,
  referrals,
  claimedReferralBonusIds,
  hasRedeemedReferral,
  onClose,
  onPromptSignIn,
  onUnreadCountChange,
  onBlockedUidsChange,
  onPolicyChanged,
  onRedeemReferralCode,
  onClaimReferralMilestone,
  onAccountTerminated,
}) => {
  const { t } = useLanguage();
  const [tab, setTab] = useState<FriendsDrawerTab>('friends');
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [busy, setBusy] = useState(false);

  // Referral redemption state
  const [redeemCodeInput, setRedeemCodeInput] = useState('');
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [redeemFeedback, setRedeemFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Safety & Moderator state
  const [profanityFilterEnabled, setProfanityFilterEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem(PROFANITY_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [friendPolicy, setFriendPolicy] = useState<FriendRequestPolicy>(
    account?.friendRequestPolicy ?? 'everyone'
  );
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [moderatorWarning, setModeratorWarning] = useState<{
    severity: 'illegal' | 'profanity';
    title: string;
    message: string;
    stepsTaken?: string[];
  } | null>(null);
  const [safetyStrikes, setSafetyStrikes] = useState(account?.moderationStrikes ?? 0);
  const [chatSuspended, setChatSuspended] = useState(Boolean(account?.chatSuspended));

  // Separate Report User / Message panel state
  const [reportDraft, setReportDraft] = useState<{
    targetUid: string;
    targetName: string;
    friendshipId?: string;
    messageSnippet?: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<SafetyReportReason>('sexual_services');
  const [reportNote, setReportNote] = useState('');
  const [reportAlsoBlock, setReportAlsoBlock] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);

  // Firestore social state (backed by friendRequests/{pairId}, chats/{pairId}, userBlocks/{pairId})
  const [incomingAll, setIncomingAll] = useState<FriendRequestDoc[]>([]);
  const [outgoingAll, setOutgoingAll] = useState<FriendRequestDoc[]>([]);
  const [blocks, setBlocks] = useState<UserBlockDoc[]>([]);
  const [activeFriendUid, setActiveFriendUid] = useState<string | null>(null);
  const [liveMessages, setLiveMessages] = useState<ChatMessageDoc[]>([]);
  const [olderMessages, setOlderMessages] = useState<ChatMessageDoc[]>([]);
  const [oldestCursor, setOldestCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const hasOlderSeedRef = useRef(false);

  const isLockedGuest = isGuestMode || !account;

  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (account?.friendRequestPolicy) {
      setFriendPolicy(account.friendRequestPolicy);
    }
    setSafetyStrikes(account?.moderationStrikes ?? 0);
    setChatSuspended(Boolean(account?.chatSuspended));
  }, [account?.friendRequestPolicy, account?.moderationStrikes, account?.chatSuspended]);

  const handleToggleProfanityFilter = (nextVal: boolean) => {
    setProfanityFilterEnabled(nextVal);
    try {
      window.localStorage.setItem(PROFANITY_PREF_KEY, String(nextVal));
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveFriendPolicy = async (nextPolicy: FriendRequestPolicy) => {
    if (!account) return;
    setFriendPolicy(nextPolicy);
    setSavingPolicy(true);
    try {
      await updateFriendRequestPolicy(account.uid, nextPolicy);
      onPolicyChanged?.(nextPolicy);
      setStatusMsg({
        type: 'ok',
        text:
          nextPolicy === 'everyone'
            ? 'Friend requests open to everyone.'
            : nextPolicy === 'contacts_only'
            ? 'Only known contacts with your Friend Code can send requests.'
            : 'All incoming friend requests are now turned off.',
      });
    } catch {
      setStatusMsg({ type: 'err', text: 'Could not update privacy setting right now.' });
    } finally {
      setSavingPolicy(false);
    }
  };

  // Load blocks once on sign-in, and hold a live listener ONLY while the drawer is open
  useEffect(() => {
    if (isLockedGuest || !account) {
      setBlocks([]);
      return;
    }
    let active = true;
    const baseQ = query(
      collection(db, 'userBlocks'),
      where('blockerUid', '==', account.uid),
      limit(30)
    );

    if (!open) {
      void getDocs(baseQ)
        .then((snap) => {
          if (!active) return;
          const list: UserBlockDoc[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<UserBlockDoc, 'id'>),
          }));
          setBlocks(list);
          onBlockedUidsChange?.(new Set(list.map((b) => b.blockedUid)));
        })
        .catch((err) => console.warn('Initial block list fetch notice:', err));
      return () => {
        active = false;
      };
    }

    const unsub = onSnapshot(
      baseQ,
      (snap) => {
        const list: UserBlockDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UserBlockDoc, 'id'>),
        }));
        setBlocks(list);
        onBlockedUidsChange?.(new Set(list.map((b) => b.blockedUid)));
      },
      (err) => console.error('Block list error:', err)
    );
    return () => {
      active = false;
      unsub();
    };
  }, [open, account?.uid, isLockedGuest, onBlockedUidsChange]);

  const blockedSet = useMemo(() => new Set(blocks.map((b) => b.blockedUid)), [blocks]);

  // One-time incoming badge check when closed; live incoming & outgoing listeners ONLY while drawer is open
  useEffect(() => {
    if (isLockedGuest || !account) {
      setIncomingAll([]);
      setOutgoingAll([]);
      return;
    }
    let active = true;
    const qIn = query(
      collection(db, 'friendRequests'),
      where('toUid', '==', account.uid),
      limit(40)
    );

    if (!open) {
      void getDocs(qIn)
        .then((snap) => {
          if (!active) return;
          const list: FriendRequestDoc[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FriendRequestDoc, 'id'>),
          }));
          setIncomingAll(list);
        })
        .catch((err) => console.warn('Initial incoming requests fetch notice:', err));
      return () => {
        active = false;
      };
    }

    const qOut = query(
      collection(db, 'friendRequests'),
      where('fromUid', '==', account.uid),
      limit(40)
    );

    const unsubIn = onSnapshot(
      qIn,
      (snap) => {
        const list: FriendRequestDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FriendRequestDoc, 'id'>),
        }));
        setIncomingAll(list);
      },
      (err) => console.error('Incoming requests error:', err)
    );

    const unsubOut = onSnapshot(
      qOut,
      (snap) => {
        const list: FriendRequestDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FriendRequestDoc, 'id'>),
        }));
        setOutgoingAll(list);
      },
      (err) => console.error('Outgoing requests error:', err)
    );

    return () => {
      active = false;
      unsubIn();
      unsubOut();
    };
  }, [open, account?.uid, isLockedGuest]);

  const visibleIncoming = useMemo(
    () =>
      incomingAll.filter((r) => r.status === 'pending' && !blockedSet.has(r.fromUid)),
    [incomingAll, blockedSet]
  );

  const outgoingRequests = useMemo(
    () => outgoingAll.filter((r) => r.status === 'pending'),
    [outgoingAll]
  );

  const visibleFriends = useMemo(() => {
    if (!account) return [];
    const seen = new Set<string>();
    const combined = [...incomingAll, ...outgoingAll];
    const list: {
      friendshipId: string;
      peerUid: string;
      peerName: string;
      peerClub: string;
    }[] = [];

    for (const fr of combined) {
      if (fr.status !== 'accepted') continue;
      const isFromMe = fr.fromUid === account.uid;
      const peerUid = isFromMe ? fr.toUid : fr.fromUid;
      if (!peerUid || blockedSet.has(peerUid) || seen.has(peerUid)) continue;
      seen.add(peerUid);
      list.push({
        friendshipId: fr.id,
        peerUid,
        peerName: isFromMe ? fr.toName : fr.fromName,
        peerClub: isFromMe ? fr.toClub || 'Club Legacy' : fr.fromClub || 'Club Legacy',
      });
    }
    return list;
  }, [incomingAll, outgoingAll, account?.uid, blockedSet]);

  // Count unclaimed referral bonuses so the badge notifies the user
  const claimableReferralCount = useMemo(() => {
    let count = 0;
    const claimed = new Set(claimedReferralBonusIds);
    for (const ref of referrals) {
      for (const m of REFERRAL_MILESTONES) {
        const key = `${ref.referredUid}_${m.id}`;
        if (m.isReached(ref) && !claimed.has(key)) {
          count += 1;
        }
      }
    }
    return count;
  }, [referrals, claimedReferralBonusIds]);

  useEffect(() => {
    onUnreadCountChange?.(visibleIncoming.length + claimableReferralCount);
  }, [visibleIncoming.length, claimableReferralCount, onUnreadCountChange]);

  const activeFriend = useMemo(
    () => visibleFriends.find((f) => f.peerUid === activeFriendUid) ?? null,
    [visibleFriends, activeFriendUid]
  );

  const activeChatId =
    account && activeFriend ? makePairId(account.uid, activeFriend.peerUid) : null;

  const messages = useMemo(() => {
    const seen = new Set<string>();
    const combined: ChatMessageDoc[] = [];
    for (const m of [...olderMessages, ...liveMessages]) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      combined.push(m);
    }
    return combined;
  }, [olderMessages, liveMessages]);

  // Subscribe to the latest 25 AES-256-GCM encrypted chat messages (tail query) + cursor pagination for older history
  useEffect(() => {
    if (!open || !activeChatId || !activeFriend || !account || isLockedGuest) {
      setLiveMessages([]);
      setOlderMessages([]);
      setOldestCursor(null);
      setHasOlderMessages(false);
      hasOlderSeedRef.current = false;
      return;
    }
    let active = true;
    let unsub: (() => void) | null = null;
    setOlderMessages([]);
    setOldestCursor(null);
    setHasOlderMessages(false);
    hasOlderSeedRef.current = false;

    const PAGE_SIZE = 25;

    const attach = (withDocIdTieBreaker: boolean) => {
      if (!active) return;
      const q = withDocIdTieBreaker
        ? query(
            collection(db, 'chats', activeChatId, 'messages'),
            orderBy('createdAt', 'desc'),
            orderBy(documentId(), 'desc'),
            limit(PAGE_SIZE)
          )
        : query(
            collection(db, 'chats', activeChatId, 'messages'),
            orderBy('createdAt', 'desc'),
            limit(PAGE_SIZE)
          );

      unsub = onSnapshot(
        q,
        (snap) => {
          const rawDesc: ChatMessageDoc[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessageDoc, 'id'>),
          }));
          void Promise.all(
            rawDesc.map(async (msg) => ({
              ...msg,
              text: await decryptChatMessage(activeChatId, account.uid, activeFriend.peerUid, msg.text),
            }))
          ).then((decryptedDesc) => {
            if (!active) return;
            const chronological = [...decryptedDesc].reverse();
            setLiveMessages(chronological);
            if (!hasOlderSeedRef.current) {
              setOldestCursor(snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null);
              setHasOlderMessages(snap.docs.length === PAGE_SIZE);
            }
            setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
          });
        },
        (err) => {
          if (withDocIdTieBreaker && (err.code === 'failed-precondition' || err.message.includes('index'))) {
            unsub?.();
            attach(false);
            return;
          }
          console.error('Chat listener error:', err);
        }
      );
    };

    attach(true);

    return () => {
      active = false;
      unsub?.();
    };
  }, [open, activeChatId, activeFriend, account?.uid, isLockedGuest]);

  const handleLoadOlderMessages = async () => {
    if (!activeChatId || !activeFriend || !account || !oldestCursor || loadingOlder) return;
    setLoadingOlder(true);
    const PAGE_SIZE = 25;
    try {
      let snap;
      try {
        snap = await getDocs(
          query(
            collection(db, 'chats', activeChatId, 'messages'),
            orderBy('createdAt', 'desc'),
            orderBy(documentId(), 'desc'),
            startAfter(oldestCursor),
            limit(PAGE_SIZE)
          )
        );
      } catch (idxErr: unknown) {
        const msg = idxErr instanceof Error ? idxErr.message : String(idxErr);
        const code = typeof idxErr === 'object' && idxErr && 'code' in idxErr ? String((idxErr as { code?: unknown }).code) : '';
        if (code === 'failed-precondition' || msg.includes('index')) {
          snap = await getDocs(
            query(
              collection(db, 'chats', activeChatId, 'messages'),
              orderBy('createdAt', 'desc'),
              startAfter(oldestCursor),
              limit(PAGE_SIZE)
            )
          );
        } else {
          throw idxErr;
        }
      }

      const rawDesc: ChatMessageDoc[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChatMessageDoc, 'id'>),
      }));
      const decryptedDesc = await Promise.all(
        rawDesc.map(async (msg) => ({
          ...msg,
          text: await decryptChatMessage(activeChatId, account.uid, activeFriend.peerUid, msg.text),
        }))
      );
      const olderChronological = [...decryptedDesc].reverse();
      hasOlderSeedRef.current = true;
      setOlderMessages((prev) => [...olderChronological, ...prev]);
      setOldestCursor(snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null);
      setHasOlderMessages(snap.docs.length === PAGE_SIZE);
    } catch (err) {
      console.error('Load older messages error:', err);
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleCopyText = async (value: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // clipboard fallback
    }
  };

  const handleShareInvite = async () => {
    if (!account) return;
    const link = buildInviteLink(account.friendCode);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join me in Club Legacy — Football Manager',
          text: `Use my invite code ${account.friendCode} in Club Legacy to claim a +€1.5M & +3 Boosts Welcome Bonus!`,
          url: link,
        });
        return;
      } catch {
        // user cancelled share, fall back to copy
      }
    }
    await handleCopyText(link, 'link');
  };

  const handleSendFriendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    setStatusMsg(null);
    const cleanCode = friendCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleanCode) return;
    if (cleanCode === account.friendCode.toUpperCase()) {
      setStatusMsg({ type: 'err', text: 'You cannot add your own Friend Code.' });
      return;
    }

    setBusy(true);
    try {
      const codeSnap = await getDoc(doc(db, 'friendCodes', cleanCode));
      if (!codeSnap.exists()) {
        setStatusMsg({ type: 'err', text: `No manager found with code "${cleanCode}".` });
        setBusy(false);
        return;
      }
      const target = codeSnap.data();
      const targetUid = String(target.uid);
      const targetName = String(target.displayName ?? 'Manager');
      const targetClub = String(target.clubName ?? 'Club Legacy');

      if (blockedSet.has(targetUid)) {
        setStatusMsg({ type: 'err', text: 'You have blocked this manager. Unblock them first.' });
        setBusy(false);
        return;
      }

      if (visibleFriends.some((f) => f.peerUid === targetUid)) {
        setStatusMsg({ type: 'err', text: `${targetName} is already on your friends list.` });
        setBusy(false);
        return;
      }

      // Check recipient's Friend Request Privacy Policy
      const targetProfileSnap = await getDoc(doc(db, 'publicProfiles', targetUid));
      if (targetProfileSnap.exists()) {
        const targetPolicy = targetProfileSnap.data().friendRequestPolicy as
          | FriendRequestPolicy
          | undefined;
        if (targetPolicy === 'none') {
          setStatusMsg({
            type: 'err',
            text: `${targetName} has disabled incoming friend requests in their privacy settings.`,
          });
          setBusy(false);
          return;
        }
      }

      const pairId = makePairId(account.uid, targetUid);
      await setDoc(doc(db, 'friendRequests', pairId), {
        fromUid: account.uid,
        toUid: targetUid,
        fromName: account.displayName.slice(0, 75),
        toName: targetName.slice(0, 75),
        fromClub: currentClubName.slice(0, 75),
        toClub: targetClub.slice(0, 75),
        status: 'pending',
        viaCode: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setFriendCodeInput('');
      setStatusMsg({ type: 'ok', text: `Friend request sent to ${targetName}!` });
    } catch (err) {
      console.error('Send friend request error:', err);
      setStatusMsg({
        type: 'err',
        text: 'Could not send request (recipient may have restricted requests or blocked you).',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptRequest = async (req: FriendRequestDoc) => {
    if (!account) return;
    setBusy(true);
    try {
      const pairId = makePairId(req.fromUid, account.uid);
      const isFromSmaller = req.fromUid < account.uid;
      const participantA = isFromSmaller ? req.fromUid : account.uid;
      const participantB = isFromSmaller ? account.uid : req.fromUid;
      const participantAName = (isFromSmaller ? req.fromName : account.displayName).slice(0, 75);
      const participantBName = (isFromSmaller ? account.displayName : req.fromName).slice(0, 75);

      const chatRef = doc(db, 'chats', pairId);
      const existingChat = await getDoc(chatRef).catch(() => null);

      // Atomically accept friendship AND initialize chat room (if missing) in one writeBatch
      const batch = writeBatch(db);
      batch.update(doc(db, 'friendRequests', req.id), {
        status: 'accepted',
        toName: account.displayName.slice(0, 75),
        toClub: currentClubName.slice(0, 75),
        updatedAt: serverTimestamp(),
      });
      if (!existingChat?.exists()) {
        batch.set(chatRef, {
          participantA,
          participantB,
          participantAName,
          participantBName,
          lastMessageText: 'Managers connected!',
          lastSenderUid: account.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setStatusMsg({ type: 'ok', text: `${req.fromName} added to your friends!` });
    } catch (err) {
      console.error('Accept request error:', err);
      setStatusMsg({ type: 'err', text: 'Could not accept friend request.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeclineRequest = async (req: FriendRequestDoc) => {
    if (!account) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, 'friendRequests', req.id), {
        status: 'declined',
        toName: account.displayName.slice(0, 75),
        toClub: currentClubName.slice(0, 75),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Decline error:', err);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFriend = async (friendshipId: string, peerUid: string) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'friendRequests', friendshipId));
      if (activeFriendUid === peerUid) {
        setActiveFriendUid(null);
        setTab('friends');
      }
      setStatusMsg({ type: 'ok', text: 'Friend removed.' });
    } catch (err) {
      console.error('Remove friend error:', err);
    } finally {
      setBusy(false);
    }
  };

  const handleBlockUser = async (targetUid: string, targetName: string, friendshipId?: string) => {
    if (!account) return;
    setBusy(true);
    try {
      const pairId = makePairId(account.uid, targetUid);
      const targetFriendId = friendshipId || pairId;
      const frRef = doc(db, 'friendRequests', targetFriendId);
      const frSnap = await getDoc(frRef).catch(() => null);

      // Atomically create block AND delete existing friendship/request in one writeBatch
      const batch = writeBatch(db);
      batch.set(doc(db, 'userBlocks', pairId), {
        pairId,
        blockerUid: account.uid,
        blockedUid: targetUid,
        blockedName: targetName.slice(0, 75),
        createdAt: serverTimestamp(),
      });
      if (frSnap?.exists()) {
        batch.delete(frRef);
      }
      await batch.commit();

      if (activeFriendUid === targetUid) {
        setActiveFriendUid(null);
        setTab('friends');
      }
      setStatusMsg({
        type: 'ok',
        text: `${targetName} has been blocked. They can no longer message or request you.`,
      });
    } catch (err) {
      console.error('Block user error:', err);
      setStatusMsg({ type: 'err', text: 'Could not block user right now.' });
    } finally {
      setBusy(false);
    }
  };

  const handleUnblockUser = async (blockId: string, blockedName: string) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'userBlocks', blockId));
      setStatusMsg({ type: 'ok', text: `${blockedName} was unblocked.` });
    } catch (err) {
      console.error('Unblock user error:', err);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account || !reportDraft || submittingReport) return;
    setSubmittingReport(true);
    try {
      const chatId = makePairId(account.uid, reportDraft.targetUid);
      if (reportAlsoBlock) {
        await handleBlockUser(
          reportDraft.targetUid,
          reportDraft.targetName,
          reportDraft.friendshipId
        );
      }
      const res = await submitUserSafetyReport({
        reporter: account,
        targetUid: reportDraft.targetUid,
        targetName: reportDraft.targetName,
        chatId,
        reason: reportReason,
        note: reportNote,
        messageSnippet: reportDraft.messageSnippet,
        alsoBlocked: reportAlsoBlock,
      });
      setReportDraft(null);
      setReportNote('');
      setReportAlsoBlock(false);
      setStatusMsg({
        type: 'ok',
        text: `Report submitted for ${reportDraft.targetName} and sent to developer (devilz4thewin@gmail.com) with ${res.stepsTaken.length} logged actions.`,
      });
    } catch {
      setStatusMsg({ type: 'err', text: 'Could not submit report right now. Please try again.' });
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account || !activeChatId || !activeFriend) return;
    const text = chatInput.trim();
    if (!text) return;

    // Run Live Chat Moderator FIRST (Illegal content ALWAYS blocked & triggers strike enforcement)
    const mod = moderateChatMessage(text, { profanityFilterEnabled });
    if (!mod.allowed) {
      if (mod.severity === 'illegal' && mod.category) {
        setSendingMsg(true);
        const enforcement = await enforceIllegalChatViolation({
          account,
          peerUid: activeFriend.peerUid,
          peerName: activeFriend.peerName,
          chatId: activeChatId,
          category: mod.category,
          currentStrikes: safetyStrikes,
        });
        setSafetyStrikes(enforcement.newStrikeCount);
        setChatSuspended(enforcement.chatSuspended);
        setModeratorWarning({
          severity: 'illegal',
          title: enforcement.accountTerminated
            ? 'Repeat Safety Violation — Account Deleted'
            : mod.warningTitle ?? 'Prohibited Content — Communication Blocked',
          message: enforcement.accountTerminated
            ? 'Repeated violation of Club Legacy safety rules detected. Your account and data have been permanently deleted and the developer has been notified.'
            : `${mod.warningMessage ?? 'This content is strictly prohibited.'} Warning #${enforcement.newStrikeCount}/2 — your chat communication is now blocked and any repeat violation will permanently delete your account.`,
          stepsTaken: enforcement.stepsTaken,
        });
        setSendingMsg(false);
        if (enforcement.accountTerminated) {
          onAccountTerminated?.();
        }
        return;
      }

      setModeratorWarning({
        severity: 'profanity',
        title: mod.warningTitle ?? 'Chat Moderator Warning',
        message: mod.warningMessage ?? 'Message blocked by chat moderation.',
      });
      return;
    }

    // If sender's chat communication is suspended after an illegal-content strike, block sending
    if (chatSuspended) {
      setModeratorWarning({
        severity: 'illegal',
        title: 'Chat Communication Blocked (Safety Suspension)',
        message:
          'Your chat access is blocked following a prohibited-content violation (sexual services, drugs, or illegal activity). Any repeated violation will result in permanent account deletion. Contact devilz4thewin@gmail.com to appeal.',
      });
      return;
    }

    setModeratorWarning(null);
    setSendingMsg(true);
    setChatInput('');
    try {
      // Encrypt outgoing message with per-chat AES-256-GCM before storing in Firestore
      const encryptedPayload = await encryptChatMessage(
        activeChatId,
        account.uid,
        activeFriend.peerUid,
        text.slice(0, 500)
      );

      const chatRef = doc(db, 'chats', activeChatId);
      const chatSnap = await getDoc(chatRef).catch(() => null);
      const msgRef = doc(collection(db, 'chats', activeChatId, 'messages'));

      // Atomically update/create chat metadata AND append encrypted message in one writeBatch
      const batch = writeBatch(db);
      if (!chatSnap?.exists()) {
        const isMeSmaller = account.uid < activeFriend.peerUid;
        batch.set(chatRef, {
          participantA: isMeSmaller ? account.uid : activeFriend.peerUid,
          participantB: isMeSmaller ? activeFriend.peerUid : account.uid,
          participantAName: (isMeSmaller ? account.displayName : activeFriend.peerName).slice(0, 75),
          participantBName: (isMeSmaller ? activeFriend.peerName : account.displayName).slice(0, 75),
          lastMessageText: '[Encrypted message]',
          lastSenderUid: account.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.update(chatRef, {
          lastMessageText: '[Encrypted message]',
          lastSenderUid: account.uid,
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(msgRef, {
        senderUid: account.uid,
        senderName: account.displayName.slice(0, 75),
        text: encryptedPayload,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (err) {
      console.error('Send chat message error:', err);
      setStatusMsg({
        type: 'err',
        text: 'Message could not be sent (recipient may have blocked messages).',
      });
    } finally {
      setSendingMsg(false);
    }
  };

  const handleSubmitRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRedeemReferralCode || !redeemCodeInput.trim()) return;
    setRedeemBusy(true);
    setRedeemFeedback(null);
    const res = await onRedeemReferralCode(redeemCodeInput);
    setRedeemFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
    if (res.ok) {
      setRedeemCodeInput('');
    }
    setRedeemBusy(false);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Friends, Chat & Invite Hub"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end overflow-hidden"
    >
      <div className="w-full max-w-md h-full max-h-full overflow-hidden bg-[#0E151D] border-l border-slate-800 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              {isLockedGuest ? (
                <Lock className="w-4 h-4 text-amber-400" />
              ) : (
                <Users className="w-4 h-4 text-emerald-400" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-white leading-tight truncate">
                {t.friendsTitle}
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                {isLockedGuest ? (
                  <span className="text-amber-300">Guest Mode · Chat Locked</span>
                ) : (
                  <>
                    <span>{t.myFriendCode}:</span>
                    <strong className="text-emerald-400">{account.friendCode}</strong>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(account.friendCode, 'code')}
                      className="text-slate-400 hover:text-white transition-colors"
                      title="Copy Friend Code"
                    >
                      {copiedType === 'code' ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit friends and settings"
            className="px-2.5 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Exit</span>
          </button>
        </div>

        {/* GUEST MODE LOCKED STATE */}
        {isLockedGuest ? (
          <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-body p-5 flex flex-col items-center text-center gap-4">
            <div className="my-auto flex flex-col items-center gap-4 w-full">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center">
              <Lock className="w-7 h-7 text-amber-400" />
            </div>
            <div className="space-y-1.5 max-w-xs">
              <h3 className="font-display text-xl font-bold text-white">
                Sign In to Unlock Chat & Friends
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                You are currently testing Club Legacy in <strong className="text-amber-300">Guest Mode</strong>.
                Live Chat, Friend Requests, and Invite-a-Friend Referral Bonuses require a verified account to keep every manager safe.
              </p>
            </div>

            <div className="w-full max-w-xs rounded-xl border border-slate-800 bg-[#0A0F14] p-3.5 text-left space-y-2 text-[11px] text-slate-300">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Your local club progress stays saved on this device when you register.</span>
              </div>
              <div className="flex items-start gap-2">
                <Shield className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>Only basic sign-in info is stored strictly to create and protect your account.</span>
              </div>
            </div>

            {onPromptSignIn && (
              <button
                type="button"
                onClick={onPromptSignIn}
                className="w-full max-w-xs py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
              >
                Sign In / Create Free Account
              </button>
            )}
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="grid grid-cols-5 border-b border-slate-800 bg-[#0A0F14] shrink-0 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setTab('friends')}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
                  tab === 'friends'
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">({visibleFriends.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('requests')}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors relative ${
                  tab === 'requests'
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                {visibleIncoming.length > 0 && (
                  <span className="px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold">
                    {visibleIncoming.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setTab('invite')}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
                  tab === 'invite'
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
                title="Invite Friends & Bonuses"
              >
                <Gift className="w-3.5 h-3.5 shrink-0" />
                {claimableReferralCount > 0 && (
                  <span className="px-1 rounded-full bg-amber-400 text-slate-950 text-[9px] font-extrabold">
                    {claimableReferralCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setTab('safety')}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
                  tab === 'safety'
                    ? 'border-sky-400 text-sky-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
                title="Chat Moderator & Privacy"
              >
                <Settings2 className="w-3.5 h-3.5 shrink-0" />
                {blocks.length > 0 && (
                  <span className="text-[10px] text-rose-400 font-mono">{blocks.length}</span>
                )}
              </button>

              <button
                type="button"
                disabled={!activeFriend}
                onClick={() => setTab('chat')}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors disabled:opacity-35 ${
                  tab === 'chat'
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
                title="Live Chat"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>

            {statusMsg && (
              <div
                className={`mx-4 mt-3 px-3 py-2 rounded-lg text-xs border flex items-center justify-between gap-2 shrink-0 ${
                  statusMsg.type === 'ok'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                }`}
              >
                <span>{statusMsg.text}</span>
                <button
                  type="button"
                  onClick={() => setStatusMsg(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* TAB 1: FRIENDS LIST */}
            {tab === 'friends' && (
              <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-body p-4 space-y-4">
                <form onSubmit={handleSendFriendRequest} className="space-y-2">
                  <label className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                    {t.addFriendPlaceholder}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={friendCodeInput}
                      onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
                      placeholder="e.g. CL9A4F2B"
                      maxLength={14}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0A0F14] border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={busy || !friendCodeInput.trim()}
                      className="px-3.5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 disabled:opacity-50 transition-colors flex items-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {t.addFriendBtn}
                    </button>
                  </div>
                </form>

                {/* Quick Invite Banner */}
                <button
                  type="button"
                  onClick={() => setTab('invite')}
                  className="w-full rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/15 p-3 flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Gift className="w-4 h-4 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-amber-200">
                        Invite Friends · Earn up to €17.5M + 23 Boosts
                      </div>
                      <div className="text-[11px] text-amber-200/75 truncate">
                        Bonus when they join + rewards as their club succeeds!
                      </div>
                    </div>
                  </div>
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                </button>

                {visibleFriends.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center space-y-2">
                    <Users className="w-7 h-7 text-slate-600 mx-auto" />
                    <p className="text-sm text-slate-300 font-medium">{t.noFriendsYet}</p>
                    <p className="text-xs text-slate-500">
                      Share your Friend Code{' '}
                      <strong className="text-emerald-400 font-mono">{account.friendCode}</strong>{' '}
                      to connect and chat live.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visibleFriends.map((friend) => (
                      <div
                        key={friend.friendshipId}
                        className="rounded-xl border border-slate-800 bg-[#0A0F14] p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {friend.peerName}
                          </div>
                          <div className="text-xs text-slate-400 truncate">{friend.peerClub}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFriendUid(friend.peerUid);
                              setTab('chat');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 text-xs font-medium flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Chat
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleBlockUser(
                                friend.peerUid,
                                friend.peerName,
                                friend.friendshipId
                              )
                            }
                            title="Block User"
                            className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRemoveFriend(friend.friendshipId, friend.peerUid)}
                            title="Remove Friend"
                            className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-amber-400 hover:border-amber-500/40 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: REQUESTS */}
            {tab === 'requests' && (
              <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-body p-4 space-y-5">
                <div className="rounded-lg border border-slate-800 bg-[#0A0F14] px-3 py-2 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    Request Privacy:{' '}
                    <strong className="text-sky-300">
                      {friendPolicy === 'everyone'
                        ? 'Anyone'
                        : friendPolicy === 'contacts_only'
                        ? 'Known Contacts Only'
                        : 'Disabled'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('safety')}
                    className="text-sky-400 hover:underline font-semibold"
                  >
                    Change
                  </button>
                </div>

                <div>
                  <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                    {t.pendingRequests} ({visibleIncoming.length})
                  </h3>
                  {visibleIncoming.length === 0 ? (
                    <p className="text-xs text-slate-500">No pending incoming requests.</p>
                  ) : (
                    <div className="space-y-2">
                      {visibleIncoming.map((req) => (
                        <div
                          key={req.id}
                          className="rounded-xl border border-slate-800 bg-[#0A0F14] p-3 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold text-white">{req.fromName}</div>
                              <div className="text-xs text-slate-400">{req.fromClub}</div>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                              {req.viaCode ? 'Via Code' : 'League'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAcceptRequest(req)}
                              className="flex-1 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 flex items-center justify-center gap-1"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              {t.accept}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeclineRequest(req)}
                              className="flex-1 py-1.5 rounded-lg border border-slate-700 text-slate-300 text-xs hover:bg-slate-800"
                            >
                              {t.decline}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleBlockUser(req.fromUid, req.fromName)}
                              title="Block User"
                              className="p-1.5 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500/15"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                    Sent Requests ({outgoingRequests.length})
                  </h3>
                  {outgoingRequests.length === 0 ? (
                    <p className="text-xs text-slate-500">No outgoing pending requests.</p>
                  ) : (
                    <div className="space-y-2">
                      {outgoingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="rounded-lg border border-slate-800/80 bg-[#0A0F14] px-3 py-2 flex items-center justify-between text-xs"
                        >
                          <span className="text-slate-200">{req.toName}</span>
                          <span className="font-mono text-amber-400">Pending</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: INVITE A FRIEND & REFERRAL BONUSES */}
            {tab === 'invite' && (
              <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-body p-4 space-y-4">
                {/* Personal Invite Card */}
                <div className="rounded-xl border border-amber-500/35 bg-gradient-to-br from-amber-500/10 via-[#0A0F14] to-emerald-500/10 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                        Invite a Friend & Earn Bonuses
                      </div>
                      <h3 className="font-display text-lg font-bold text-white leading-tight mt-0.5">
                        Grow Your Manager Network
                      </h3>
                    </div>
                    <Gift className="w-5 h-5 text-amber-400 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Share your personal invite link or code. Your friend gets{' '}
                    <strong className="text-emerald-300">
                      +{formatMoneyShort(REFERRAL_WELCOME_BONUS.cash)} &amp; +{REFERRAL_WELCOME_BONUS.boostShots} Boosts
                    </strong>
                    , and you earn rewards when they join AND whenever their club hits milestones!
                  </p>

                  <div className="rounded-lg border border-slate-700 bg-[#080D14] px-3 py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-mono text-slate-500 uppercase">Your Invite Code</div>
                      <div className="text-base font-mono font-bold text-emerald-400 tracking-wider">
                        {account.friendCode}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyText(account.friendCode, 'code')}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-1"
                      >
                        {copiedType === 'code' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Code
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShareInvite()}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs hover:bg-amber-300 flex items-center gap-1"
                      >
                        {copiedType === 'link' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                        {copiedType === 'link' ? 'Copied!' : 'Invite Link'}
                      </button>
                    </div>
                  </div>

                  {/* Inviter Bonus Tiers Overview */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    {REFERRAL_MILESTONES.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg border border-slate-800 bg-[#080D14]/90 p-2"
                      >
                        <div className="font-semibold text-white truncate">{m.title}</div>
                        <div className="text-emerald-400 font-mono text-[10px] mt-0.5">
                          +{formatMoneyShort(m.rewardCash)} · +{m.rewardBoostShots} Boosts
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Redeem a Friend's Code */}
                {!hasRedeemedReferral && onRedeemReferralCode && (
                  <form
                    onSubmit={handleSubmitRedeemCode}
                    className="rounded-xl border border-slate-800 bg-[#0A0F14] p-3.5 space-y-2"
                  >
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-300">
                      Were you invited by a friend? Redeem Code
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={redeemCodeInput}
                        onChange={(e) => setRedeemCodeInput(e.target.value.toUpperCase())}
                        placeholder="Friend's code (e.g. CL9A4F2B)"
                        maxLength={14}
                        className="flex-1 px-3 py-2 rounded-lg bg-[#0E151D] border border-slate-700 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                      />
                      <button
                        type="submit"
                        disabled={redeemBusy || !redeemCodeInput.trim()}
                        className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs disabled:opacity-50"
                      >
                        {redeemBusy ? '...' : 'Redeem'}
                      </button>
                    </div>
                    {redeemFeedback && (
                      <p
                        className={`text-xs ${
                          redeemFeedback.type === 'ok' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {redeemFeedback.text}
                      </p>
                    )}
                  </form>
                )}

                {/* Invited Friends Live Progress & Claimable Bonuses */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Invited Friends ({referrals.length})
                    </h4>
                    {claimableReferralCount > 0 && (
                      <span className="text-[11px] font-mono text-amber-300 font-bold">
                        {claimableReferralCount} Reward(s) Ready!
                      </span>
                    )}
                  </div>

                  {referrals.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-800 p-5 text-center text-xs text-slate-500">
                      No invited friends yet. Share your link above — as soon as a friend joins and wins matches, your bonuses &amp; Social Achievements unlock here!
                    </div>
                  ) : (
                    referrals.map((ref) => (
                      <div
                        key={ref.referredUid}
                        className="rounded-xl border border-slate-800 bg-[#0A0F14] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">
                              {ref.referredName}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {ref.referredClub} · {ref.matchesWon}W · Campus Lv {ref.campusLevelSum} ·{' '}
                              OVR {ref.clubOvr}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {REFERRAL_MILESTONES.map((m) => {
                            const key = `${ref.referredUid}_${m.id}`;
                            const reached = m.isReached(ref);
                            const claimed = claimedReferralBonusIds.includes(key);

                            return (
                              <div
                                key={m.id}
                                className="rounded-lg border border-slate-800/80 bg-[#0E151D] px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <div className="font-medium text-slate-200 truncate">{m.title}</div>
                                  <div className="text-[10px] font-mono text-emerald-400">
                                    +{formatMoneyShort(m.rewardCash)} · +{m.rewardBoostShots} Boosts
                                  </div>
                                </div>
                                {claimed ? (
                                  <span className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-mono shrink-0">
                                    Claimed
                                  </span>
                                ) : reached ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onClaimReferralMilestone?.(
                                        key,
                                        m.rewardCash,
                                        m.rewardBoostShots,
                                        `${m.title} (${ref.referredName})`
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] shrink-0"
                                  >
                                    Claim
                                  </button>
                                ) : (
                                  <span className="px-2 py-1 rounded bg-slate-800 text-slate-500 text-[10px] font-mono shrink-0">
                                    In Progress
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: CHAT MODERATOR, PRIVACY & BLOCKED USERS */}
            {tab === 'safety' && (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-5">
                {/* Settings Section Header with Exit */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <Settings2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white truncate">
                      Chat &amp; Privacy Settings
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-2.5 py-1 rounded-md border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <X className="w-3.5 h-3.5 shrink-0" />
                    <span>Exit Settings</span>
                  </button>
                </div>

                {/* Chat Moderator Section */}
                <div className="rounded-xl border border-slate-800 bg-[#0A0F14] p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-sky-400 shrink-0" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Chat Moderator Controls
                    </h3>
                  </div>

                  {/* Always-ON Illegal Safety Monitor */}
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-[11px] text-emerald-100 leading-relaxed">
                      <strong className="block text-emerald-300">
                        Zero-Tolerance Safety Monitor &amp; AES-256 Encryption: ALWAYS ON
                      </strong>
                      Friendly football banter is welcome! However, offering sexual services, drugs,
                      narcotics, weapons, scams, threats, or other illegal activity immediately blocks
                      the sender&apos;s chat communication and permanently deletes the account on repeat
                      violations. All direct messages are encrypted with AES-256-GCM.
                    </div>
                  </div>

                  {/* Toggleable Profanity Filter */}
                  <div className="rounded-lg border border-slate-800 bg-[#0E151D] p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">Profanity Filter</div>
                      <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                        {profanityFilterEnabled
                          ? 'ON — Swear words are blocked & censored (****).'
                          : 'OFF — Mild profanity is allowed (illegal content stays strictly blocked).'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={profanityFilterEnabled}
                      onClick={() => handleToggleProfanityFilter(!profanityFilterEnabled)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors shrink-0 ${
                        profanityFilterEnabled
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {profanityFilterEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                {/* Friend Request Privacy Setting */}
                <div className="rounded-xl border border-slate-800 bg-[#0A0F14] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Who Can Send You Friend Requests?
                    </h3>
                    {savingPolicy && (
                      <span className="text-[10px] font-mono text-sky-400">Saving...</span>
                    )}
                  </div>
                  {(
                    [
                      {
                        id: 'everyone' as FriendRequestPolicy,
                        title: 'Everyone (Random Managers & Friends)',
                        desc: 'Any manager in Online Leagues or with your Friend Code can send requests.',
                      },
                      {
                        id: 'contacts_only' as FriendRequestPolicy,
                        title: 'Known Contacts Only (Friend Code Required)',
                        desc: 'Blocks random stranger requests from leagues. Only people with your personal code can add you.',
                      },
                      {
                        id: 'none' as FriendRequestPolicy,
                        title: 'No One (Requests Disabled)',
                        desc: 'Nobody can send you new friend requests until you re-enable them.',
                      },
                    ]
                  ).map((opt) => {
                    const active = friendPolicy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={savingPolicy}
                        onClick={() => void handleSaveFriendPolicy(opt.id)}
                        className={`w-full text-left rounded-lg border p-3 transition-colors ${
                          active
                            ? 'border-sky-500/60 bg-sky-500/15 text-white'
                            : 'border-slate-800 bg-[#0E151D] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{opt.title}</span>
                          <span
                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                              active ? 'border-sky-400 bg-sky-400' : 'border-slate-600'
                            }`}
                          >
                            {active && <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Blocked Users List */}
                <div className="rounded-xl border border-slate-800 bg-[#0A0F14] p-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Ban className="w-4 h-4 text-rose-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Blocked Users ({blocks.length})
                    </h3>
                  </div>
                  {blocks.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No blocked managers. Blocking someone instantly stops all messages and friend
                      requests between you.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {blocks.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-lg border border-slate-800 bg-[#0E151D] p-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="text-xs font-semibold text-white truncate">
                            {b.blockedName}
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUnblockUser(b.id, b.blockedName)}
                            className="px-2.5 py-1 rounded-md border border-slate-700 text-xs text-slate-300 hover:text-white hover:bg-slate-800 shrink-0"
                          >
                            Unblock
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <X className="w-3.5 h-3.5 shrink-0" />
                  <span>Exit Settings</span>
                </button>
              </div>
            )}

            {/* TAB 5: REAL-TIME MODERATED CHAT */}
            {tab === 'chat' && activeFriend && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="px-4 py-2.5 border-b border-slate-800 bg-[#0A0F14] flex items-center justify-between gap-2 shrink-0">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {activeFriend.peerName}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate flex items-center gap-1.5">
                      <span>{activeFriend.peerClub}</span>
                      <span>·</span>
                      <span className={profanityFilterEnabled ? 'text-emerald-400' : 'text-amber-300'}>
                        {profanityFilterEnabled ? 'Filter ON' : 'Profanity OFF'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTab('safety')}
                      className="px-2 py-1 rounded-md border border-slate-700 text-[11px] text-slate-300 hover:bg-slate-800"
                      title="Moderator & Filter Settings"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setReportDraft({
                          targetUid: activeFriend.peerUid,
                          targetName: activeFriend.peerName,
                          friendshipId: activeFriend.friendshipId,
                        })
                      }
                      className="px-2 py-1 rounded-md border border-amber-500/45 text-amber-300 hover:bg-amber-500/15 text-[11px] font-semibold flex items-center gap-1"
                    >
                      <Flag className="w-3 h-3" />
                      Report
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleBlockUser(
                          activeFriend.peerUid,
                          activeFriend.peerName,
                          activeFriend.friendshipId
                        )
                      }
                      className="px-2 py-1 rounded-md border border-rose-500/45 text-rose-400 hover:bg-rose-500/15 text-[11px] font-semibold flex items-center gap-1"
                    >
                      <Ban className="w-3 h-3" />
                      Block
                    </button>
                  </div>
                </div>

                {/* Inline Safety Report Panel (Separate from Block) */}
                {reportDraft && (
                  <form
                    onSubmit={handleSubmitReport}
                    className="mx-3 mt-2.5 rounded-xl border border-amber-500/45 bg-[#121926] p-3 space-y-2.5 shrink-0 shadow-lg"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                        <Flag className="w-3.5 h-3.5 shrink-0" />
                        <span>Report {reportDraft.targetName}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReportDraft(null)}
                        className="text-slate-400 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-snug">
                      Friendly football banter is allowed. Report sexual services, drugs, scams, or
                      serious abuse — our team receives an instant alert with all steps taken.
                    </p>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-mono uppercase text-slate-400">
                        Reason
                      </label>
                      <select
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value as SafetyReportReason)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#0A0F14] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
                      >
                        {SAFETY_REPORT_REASONS.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      value={reportNote}
                      onChange={(e) => setReportNote(e.target.value)}
                      placeholder="Optional details (what happened)..."
                      rows={2}
                      maxLength={500}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0A0F14] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 resize-none"
                    />
                    <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={reportAlsoBlock}
                        onChange={(e) => setReportAlsoBlock(e.target.checked)}
                        className="rounded border-slate-600"
                      />
                      <span>Also block {reportDraft.targetName} immediately</span>
                    </label>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReportDraft(null)}
                        className="px-2.5 py-1 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingReport}
                        className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs disabled:opacity-50"
                      >
                        {submittingReport ? 'Sending...' : 'Submit Report'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Chat Suspended Banner (Illegal Violation Enforcement) */}
                {chatSuspended && (
                  <div
                    role="alert"
                    className="mx-3 mt-2.5 px-3 py-2.5 rounded-xl border border-rose-500/60 bg-rose-950/50 text-rose-100 text-xs flex items-start gap-2 shrink-0"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-bold text-rose-200">
                        Chat Communication Blocked (Strike {Math.max(1, safetyStrikes)}/2)
                      </div>
                      <p className="text-[11px] text-rose-200/90 leading-snug">
                        Offering sexual services, drugs, or illegal items is strictly prohibited.
                        Repeated violations result in permanent account deletion.
                      </p>
                    </div>
                  </div>
                )}

                {/* Live Chat Moderator Warning Banner */}
                {moderatorWarning && (
                  <div
                    role="alert"
                    className={`mx-3 mt-2.5 px-3 py-2.5 rounded-xl border text-xs flex items-start gap-2.5 shrink-0 ${
                      moderatorWarning.severity === 'illegal'
                        ? 'border-rose-500/60 bg-rose-500/15 text-rose-100'
                        : 'border-amber-500/50 bg-amber-500/10 text-amber-100'
                    }`}
                  >
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        moderatorWarning.severity === 'illegal'
                          ? 'text-rose-400'
                          : 'text-amber-400'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold">{moderatorWarning.title}</div>
                      <p className="text-[11px] opacity-90 mt-0.5 leading-snug">
                        {moderatorWarning.message}
                      </p>
                      {moderatorWarning.severity === 'illegal' && (
                        <p className="text-[10px] font-mono text-rose-300 mt-1">
                          Enforcement Notice: Strike #{Math.max(1, safetyStrikes)}/2 · Developer alerted.
                          Repeated violations permanently delete the account.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setModeratorWarning(null)}
                      className="text-slate-300 hover:text-white shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-body p-4 space-y-2.5">
                  <div className="text-[10px] font-mono text-center text-slate-400 pb-1 leading-relaxed">
                    AES-256 Encrypted Chat · Friendly football banter welcome! Sexual services, drugs,
                    and illegal offers are strictly blocked &amp; lead to account deletion.
                  </div>
                  {hasOlderMessages && (
                    <div className="flex justify-center pb-1">
                      <button
                        type="button"
                        disabled={loadingOlder}
                        onClick={() => void handleLoadOlderMessages()}
                        className="px-3 py-1 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-[11px] font-mono text-slate-300 disabled:opacity-50 transition-colors"
                      >
                        {loadingOlder ? 'Loading older messages...' : 'Load Older Messages'}
                      </button>
                    </div>
                  )}
                  {messages.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8">
                      Start a conversation with {activeFriend.peerName}.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.senderUid === account.uid;
                      const inspected = inspectIncomingChatMessage(m.text, profanityFilterEnabled);

                      if (inspected.isIllegal) {
                        return (
                          <div
                            key={m.id}
                            className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-3 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center gap-1.5 text-rose-300 font-bold">
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                              <span>{inspected.illegalTitle}</span>
                            </div>
                            <p className="text-[11px] text-rose-100/90 leading-snug">
                              {inspected.illegalWarning}
                            </p>
                            {!mine && (
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReportDraft({
                                      targetUid: activeFriend.peerUid,
                                      targetName: activeFriend.peerName,
                                      friendshipId: activeFriend.friendshipId,
                                      messageSnippet: `[Blocked ${inspected.illegalCategory || 'illegal'} message]`,
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 font-bold text-[11px] hover:bg-amber-400 inline-flex items-center gap-1"
                                >
                                  <Flag className="w-3 h-3" />
                                  Report
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleBlockUser(
                                      activeFriend.peerUid,
                                      activeFriend.peerName,
                                      activeFriend.friendshipId
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-md bg-rose-500 text-white font-bold text-[11px] hover:bg-rose-400 inline-flex items-center gap-1"
                                >
                                  <Ban className="w-3 h-3" />
                                  Block
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                              mine
                                ? 'bg-emerald-500 text-slate-950 font-medium rounded-br-sm'
                                : 'bg-slate-800/90 text-slate-100 rounded-bl-sm'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{inspected.displayText}</p>
                            {inspected.wasCensored && (
                              <span
                                className={`block text-[9px] font-mono mt-0.5 ${
                                  mine ? 'text-slate-900/70' : 'text-slate-400'
                                }`}
                              >
                                Filtered by profanity setting
                              </span>
                            )}
                          </div>
                          {!mine && (
                            <div className="flex items-center gap-2 mt-0.5 px-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setReportDraft({
                                    targetUid: activeFriend.peerUid,
                                    targetName: activeFriend.peerName,
                                    friendshipId: activeFriend.friendshipId,
                                    messageSnippet: inspected.displayText.slice(0, 160),
                                  })
                                }
                                className="text-[10px] text-slate-500 hover:text-amber-300 inline-flex items-center gap-0.5 transition-colors"
                              >
                                <Flag className="w-2.5 h-2.5" />
                                Report
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleBlockUser(
                                    activeFriend.peerUid,
                                    activeFriend.peerName,
                                    activeFriend.friendshipId
                                  )
                                }
                                className="text-[10px] text-slate-500 hover:text-rose-400 inline-flex items-center gap-0.5 transition-colors"
                              >
                                <Ban className="w-2.5 h-2.5" />
                                Block
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                  <div ref={chatBottomRef} />
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className="p-3 border-t border-slate-800 bg-[#0A0F14] flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={
                      chatSuspended
                        ? 'Chat communication blocked due to safety violation...'
                        : t.sendMessagePlaceholder
                    }
                    maxLength={500}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0E151D] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg || !chatInput.trim()}
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 disabled:opacity-50 flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {t.send}
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
