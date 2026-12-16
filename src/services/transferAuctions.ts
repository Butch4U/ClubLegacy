import { User } from 'firebase/auth';
import {
  collection,
  doc,
  documentId,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AUCTION_CYCLE_MS,
  AUCTION_CYCLE_SECONDS,
  AUCTION_EXTENSION_RESET_MS,
  AUCTION_EXTENSION_WINDOW_MS,
  AUCTION_MAX_EXTENSIONS,
} from '../data/campusConfig';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Club, Player, Position, TransferTarget } from '../types/game';

export interface AuctionCycleInfo {
  cycleId: number;
  startsAtMs: number;
  endsAtMs: number;
  secondsRemaining: number;
  formattedCountdown: string;
}

export function getAuctionCycleInfo(nowMs = Date.now()): AuctionCycleInfo {
  const cycleId = Math.floor(nowMs / AUCTION_CYCLE_MS);
  const startsAtMs = cycleId * AUCTION_CYCLE_MS;
  const endsAtMs = startsAtMs + AUCTION_CYCLE_MS;
  const secondsRemaining = Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  return {
    cycleId,
    startsAtMs,
    endsAtMs,
    secondsRemaining,
    formattedCountdown: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
  };
}

export interface AuctionBidOutcome {
  allowed: boolean;
  reason?: 'expired' | 'invalid_amount';
  finalBid: number;
  minRequiredBid: number;
  nextEndsAtMs: number;
  extended: boolean;
  nextExtensionCount: number;
}

/**
 * Pure real-auction rule evaluator:
 * 1. Rejects any bid after 00:00 (strict closing gavel).
 * 2. Enforces opening ask (first bid) or currentBid + minIncrement (subsequent bids), rounded to €25K steps.
 * 3. Anti-sniping 10-second soft-close: any valid bid placed in the final 10s resets the closing clock to 00:10
 *    (up to AUCTION_MAX_EXTENSIONS consecutive extensions).
 */
export function computeAuctionBidOutcome(params: {
  currentEndsAtMs: number;
  currentBid: number;
  askingPrice: number;
  minIncrement: number;
  hasBids: boolean;
  extensionCount?: number;
  requestedBid?: number;
  nowMs?: number;
}): AuctionBidOutcome {
  const {
    currentEndsAtMs,
    currentBid,
    askingPrice,
    minIncrement,
    hasBids,
    extensionCount = 0,
    requestedBid,
    nowMs = Date.now(),
  } = params;

  const minRequiredBid = hasBids ? currentBid + minIncrement : askingPrice;
  const remainingMs = currentEndsAtMs - nowMs;

  if (remainingMs <= 0) {
    return {
      allowed: false,
      reason: 'expired',
      finalBid: minRequiredBid,
      minRequiredBid,
      nextEndsAtMs: currentEndsAtMs,
      extended: false,
      nextExtensionCount: extensionCount,
    };
  }

  const rawBid = typeof requestedBid === 'number' && Number.isFinite(requestedBid)
    ? requestedBid
    : minRequiredBid;
  const roundedBid = Math.max(
    minRequiredBid,
    Math.min(1_400_000_000, Math.round(rawBid / 25_000) * 25_000)
  );

  // Real auction soft-close extension: if a bid lands within the last 10 seconds, extend clock to full 10s remaining
  const inSoftCloseWindow =
    remainingMs <= AUCTION_EXTENSION_WINDOW_MS && extensionCount < AUCTION_MAX_EXTENSIONS;
  const extendedEndsAtMs = inSoftCloseWindow
    ? Math.max(currentEndsAtMs, nowMs + AUCTION_EXTENSION_RESET_MS)
    : currentEndsAtMs;
  const extended = inSoftCloseWindow && extendedEndsAtMs > currentEndsAtMs;

  return {
    allowed: true,
    finalBid: roundedBid,
    minRequiredBid,
    nextEndsAtMs: extendedEndsAtMs,
    extended,
    nextExtensionCount: extended ? extensionCount + 1 : extensionCount,
  };
}

export interface SharedAuctionDoc {
  lotId: string;
  source: 'generated' | 'user';
  status: 'open' | 'closed';
  cycleId: number;
  sellerUid: string;
  sellingClub: string;
  playerId: string;
  playerName: string;
  playerNationality: string;
  playerPosition: Position;
  playerAge: number;
  playerRating: number;
  playerPotential: number;
  playerWage: number;
  playerIsWonderkid: boolean;
  estimatedValue: number;
  askingPrice: number;
  currentBid: number;
  minIncrement: number;
  highestBidder: string;
  highestBidderUid: string;
  bidCount: number;
  endsAtMs: number;
  extensionCount: number;
}

function sanitizeId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
  return clean.length >= 4 ? clean : `lot_${clean || 'x'}_${Date.now().toString(36)}`;
}

export function sharedAuctionToTarget(
  docData: SharedAuctionDoc,
  currentUid: string | null,
  nowMs = Date.now()
): TransferTarget {
  const player: Player = {
    id: docData.playerId,
    name: docData.playerName,
    nationality: docData.playerNationality,
    position: docData.playerPosition,
    age: docData.playerAge,
    rating: docData.playerRating,
    potential: docData.playerPotential,
    xp: 25,
    stamina: 95,
    morale: 82,
    form: 7.0,
    value: docData.estimatedValue,
    wage: docData.playerWage,
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    isWonderkid: docData.playerIsWonderkid,
    injuredMatches: 0,
    sharpness: 3,
  };

  return {
    id: docData.lotId,
    player,
    sellingClub: docData.sellingClub,
    sellerUid: docData.sellerUid,
    isUserListing: Boolean(currentUid && docData.sellerUid === currentUid),
    source: docData.source,
    estimatedValue: docData.estimatedValue,
    askingPrice: docData.askingPrice,
    isAuction: true,
    currentBid: docData.currentBid,
    highestBidder: docData.highestBidder || 'No Bids Yet',
    highestBidderUid: docData.highestBidderUid || '',
    cycleId: docData.cycleId,
    endsAtMs: docData.endsAtMs,
    endsAtRoundTick: Math.max(0, Math.ceil((docData.endsAtMs - nowMs) / 1000)),
    minIncrement: docData.minIncrement,
    bidCount: docData.bidCount,
    extensionCount: docData.extensionCount,
    userHasBid: Boolean(currentUid && docData.highestBidderUid === currentUid),
  };
}

/**
 * Subscribes to live user-only open auctions in Firestore (user listings + active user bids on generated lots),
 * ordered soonest-ending first with a tight 25-lot cap and automatic unindexed fallback.
 */
export function subscribeOpenTransferAuctions(
  onUpdate: (docs: SharedAuctionDoc[]) => void,
  onError?: (err: unknown) => void
): () => void {
  let active = true;
  let unsub: (() => void) | null = null;

  const parseSnap = (docs: { id: string; data: () => Record<string, unknown> }[]) => {
    const items: SharedAuctionDoc[] = [];
    docs.forEach((docSnap) => {
      const d = docSnap.data();
      if (d && typeof d.lotId === 'string' && typeof d.playerName === 'string') {
        items.push({
          lotId: d.lotId,
          source: d.source === 'user' ? 'user' : 'generated',
          status: d.status === 'closed' ? 'closed' : 'open',
          cycleId: Number(d.cycleId) || 0,
          sellerUid: String(d.sellerUid || 'system'),
          sellingClub: String(d.sellingClub || 'Transfer Pool'),
          playerId: String(d.playerId || docSnap.id),
          playerName: String(d.playerName),
          playerNationality: String(d.playerNationality || 'International'),
          playerPosition: (['GK', 'DEF', 'MID', 'FWD'].includes(String(d.playerPosition))
            ? d.playerPosition
            : 'MID') as Position,
          playerAge: Number(d.playerAge) || 24,
          playerRating: Number(d.playerRating) || 72,
          playerPotential: Number(d.playerPotential) || 76,
          playerWage: Number(d.playerWage) || 12000,
          playerIsWonderkid: Boolean(d.playerIsWonderkid),
          estimatedValue: Number(d.estimatedValue) || 1_000_000,
          askingPrice: Number(d.askingPrice) || 1_000_000,
          currentBid: Number(d.currentBid) || 1_000_000,
          minIncrement: Number(d.minIncrement) || 100_000,
          highestBidder: String(d.highestBidder || ''),
          highestBidderUid: String(d.highestBidderUid || ''),
          bidCount: Number(d.bidCount) || 0,
          endsAtMs: Number(d.endsAtMs) || Date.now() + AUCTION_CYCLE_MS,
          extensionCount: Math.max(0, Number(d.extensionCount) || 0),
        });
      }
    });
    items.sort((a, b) => a.endsAtMs - b.endsAtMs);
    onUpdate(items);
  };

  const attach = (indexed: boolean) => {
    if (!active) return;
    const q = indexed
      ? query(
          collection(db, 'transferAuctions'),
          where('status', '==', 'open'),
          orderBy('endsAtMs', 'asc'),
          orderBy(documentId(), 'asc'),
          limit(25)
        )
      : query(
          collection(db, 'transferAuctions'),
          where('status', '==', 'open'),
          limit(25)
        );

    unsub = onSnapshot(
      q,
      (snap) => parseSnap(snap.docs),
      (err) => {
        if (indexed && (err.code === 'failed-precondition' || err.message.includes('index'))) {
          unsub?.();
          attach(false);
          return;
        }
        if (onError) onError(err);
        try {
          handleFirestoreError(err, OperationType.LIST, 'transferAuctions');
        } catch {
          // Non-fatal fallback to local cycle lots
        }
      }
    );
  };

  attach(true);

  return () => {
    active = false;
    unsub?.();
  };
}

/**
 * Lists a user's squad player onto the shared 4-minute user-only auction market.
 */
export async function publishUserAuctionListing(params: {
  user: User;
  club: Club;
  player: Player;
  askingPrice: number;
  nowMs?: number;
}): Promise<{ lotId: string; endsAtMs: number; cycleId: number } | null> {
  const { user, club, player, askingPrice, nowMs = Date.now() } = params;
  const cycle = getAuctionCycleInfo(nowMs);
  const lotId = sanitizeId(`uauc_${cycle.cycleId}_${user.uid.slice(0, 8)}_${player.id.slice(-8)}`);
  const endsAtMs = nowMs + AUCTION_CYCLE_SECONDS * 1000;
  const cleanAsk = Math.max(50_000, Math.min(999_000_000, Math.round(askingPrice / 25_000) * 25_000));
  const estVal = Math.max(50_000, Math.min(499_000_000, Math.round(player.value / 25_000) * 25_000));
  const minIncrement = Math.max(50_000, Math.min(25_000_000, Math.round((cleanAsk * 0.05) / 25_000) * 25_000));

  const payload = {
    lotId,
    source: 'user' as const,
    status: 'open' as const,
    cycleId: cycle.cycleId,
    sellerUid: user.uid,
    sellingClub: club.name.slice(0, 80),
    playerId: sanitizeId(player.id),
    playerName: player.name.slice(0, 80),
    playerNationality: (player.nationality || 'International').slice(0, 60),
    playerPosition: player.position,
    playerAge: Math.max(16, Math.min(32, Math.round(player.age))),
    playerRating: Math.max(50, Math.min(99, Math.round(player.rating))),
    playerPotential: Math.max(
      Math.max(50, Math.min(99, Math.round(player.rating))),
      Math.min(99, Math.round(player.potential))
    ),
    playerWage: Math.max(1000, Math.min(2_000_000, Math.round(player.wage))),
    playerIsWonderkid: Boolean(player.isWonderkid),
    estimatedValue: estVal,
    askingPrice: cleanAsk,
    currentBid: cleanAsk,
    minIncrement,
    highestBidder: '',
    highestBidderUid: '',
    bidCount: 0,
    endsAtMs,
    extensionCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'transferAuctions', lotId), payload);
    return { lotId, endsAtMs, cycleId: cycle.cycleId };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, `transferAuctions/${lotId}`);
    } catch {
      // Allow graceful local listing fallback if offline
    }
    return null;
  }
}

export interface PlaceSharedBidResult {
  ok: boolean;
  reason?: 'closed' | 'own_listing' | 'already_leading' | 'outbid' | 'error';
  finalBid?: number;
  endsAtMs?: number;
  extended?: boolean;
  extensionCount?: number;
  bidCount?: number;
}

/**
 * Places a real-user bid atomically via Firestore transaction so concurrent bids never overwrite each other.
 * Enforces real auction rules:
 * - No bids after 00:00
 * - No seller self-bidding & no outbidding yourself
 * - Strict minimum bid increment
 * - Automatic 10-second anti-sniping soft-close extension on bids made in the final 10 seconds
 */
export async function placeSharedAuctionBid(params: {
  user: User;
  club: Club;
  lot: TransferTarget;
  bidAmount: number;
}): Promise<PlaceSharedBidResult> {
  const { user, club, lot, bidAmount } = params;
  const lotId = sanitizeId(lot.id);
  const ref = doc(db, 'transferAuctions', lotId);
  const cleanBid = Math.max(50_000, Math.min(1_400_000_000, Math.round(bidAmount / 25_000) * 25_000));

  try {
    return await runTransaction(db, async (tx) => {
      const nowMs = Date.now();
      const existingSnap = await tx.get(ref);

      if (existingSnap.exists()) {
        const existingData = existingSnap.data();
        if (existingData.status !== 'open') {
          return { ok: false, reason: 'closed' as const };
        }
        if (existingData.sellerUid === user.uid) {
          return { ok: false, reason: 'own_listing' as const };
        }
        if (existingData.highestBidderUid === user.uid) {
          return { ok: false, reason: 'already_leading' as const };
        }

        const prevBidCount = Number(existingData.bidCount) || 0;
        const prevEndsAtMs = Number(existingData.endsAtMs) || nowMs;
        const prevExtCount = Math.max(0, Number(existingData.extensionCount) || 0);
        const existingBid = Number(existingData.currentBid) || 0;
        const existingAsk = Number(existingData.askingPrice) || cleanBid;
        const existingMinInc = Number(existingData.minIncrement) || 50_000;

        const outcome = computeAuctionBidOutcome({
          currentEndsAtMs: prevEndsAtMs,
          currentBid: existingBid,
          askingPrice: existingAsk,
          minIncrement: existingMinInc,
          hasBids: prevBidCount > 0,
          extensionCount: prevExtCount,
          requestedBid: cleanBid,
          nowMs,
        });

        if (!outcome.allowed) {
          return { ok: false, reason: 'closed' as const };
        }

        // Real auction rule: if a competing bid jumped above the user's intended bid, reject instead of silently overcharging
        if (cleanBid < outcome.minRequiredBid) {
          return {
            ok: false,
            reason: 'outbid' as const,
            finalBid: outcome.minRequiredBid,
            endsAtMs: prevEndsAtMs,
          };
        }

        const nextBidCount = prevBidCount + 1;
        tx.update(ref, {
          currentBid: outcome.finalBid,
          highestBidder: club.name.slice(0, 80),
          highestBidderUid: user.uid,
          bidCount: nextBidCount,
          endsAtMs: outcome.nextEndsAtMs,
          extensionCount: outcome.nextExtensionCount,
          updatedAt: serverTimestamp(),
        });

        return {
          ok: true,
          finalBid: outcome.finalBid,
          endsAtMs: outcome.nextEndsAtMs,
          extended: outcome.extended,
          extensionCount: outcome.nextExtensionCount,
          bidCount: nextBidCount,
        };
      }

      // First human user to bid on a generated 4-minute lot -> publish it so all users can compete!
      const cycle = getAuctionCycleInfo(nowMs);
      const baseEndsAtMs = lot.endsAtMs ?? cycle.endsAtMs;
      const ask = Math.max(50_000, Math.min(999_000_000, Math.round(lot.askingPrice / 25_000) * 25_000));
      const minInc = Math.max(50_000, Math.min(25_000_000, Math.round(lot.minIncrement / 25_000) * 25_000));
      const outcome = computeAuctionBidOutcome({
        currentEndsAtMs: baseEndsAtMs,
        currentBid: ask,
        askingPrice: ask,
        minIncrement: minInc,
        hasBids: false,
        extensionCount: 0,
        requestedBid: cleanBid,
        nowMs,
      });

      if (!outcome.allowed) {
        return { ok: false, reason: 'closed' as const };
      }

      const estVal = Math.max(
        50_000,
        Math.min(499_000_000, Math.round((lot.estimatedValue ?? lot.player.value) / 25_000) * 25_000)
      );

      tx.set(ref, {
        lotId,
        source: 'generated' as const,
        status: 'open' as const,
        cycleId: lot.cycleId ?? cycle.cycleId,
        sellerUid: 'system',
        sellingClub: (lot.sellingClub || 'Global Player Pool').slice(0, 80),
        playerId: sanitizeId(lot.player.id),
        playerName: lot.player.name.slice(0, 80),
        playerNationality: (lot.player.nationality || 'International').slice(0, 60),
        playerPosition: lot.player.position,
        playerAge: Math.max(16, Math.min(32, Math.round(lot.player.age))),
        playerRating: Math.max(50, Math.min(99, Math.round(lot.player.rating))),
        playerPotential: Math.max(
          Math.max(50, Math.min(99, Math.round(lot.player.rating))),
          Math.min(99, Math.round(lot.player.potential))
        ),
        playerWage: Math.max(1000, Math.min(2_000_000, Math.round(lot.player.wage))),
        playerIsWonderkid: Boolean(lot.player.isWonderkid),
        estimatedValue: estVal,
        askingPrice: ask,
        currentBid: outcome.finalBid,
        minIncrement: minInc,
        highestBidder: club.name.slice(0, 80),
        highestBidderUid: user.uid,
        bidCount: 1,
        endsAtMs: outcome.nextEndsAtMs,
        extensionCount: outcome.nextExtensionCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        ok: true,
        finalBid: outcome.finalBid,
        endsAtMs: outcome.nextEndsAtMs,
        extended: outcome.extended,
        extensionCount: outcome.nextExtensionCount,
        bidCount: 1,
      };
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, `transferAuctions/${lotId}`);
    } catch {
      // Allow graceful local fallback
    }
    return { ok: false, reason: 'error' };
  }
}

export async function closeSharedAuction(lotId: string): Promise<void> {
  const cleanId = sanitizeId(lotId);
  try {
    await updateDoc(doc(db, 'transferAuctions', cleanId), {
      status: 'closed',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Already closed or local-only lot
  }
}
