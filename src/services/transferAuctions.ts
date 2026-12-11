import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AUCTION_CYCLE_MS, AUCTION_CYCLE_SECONDS } from '../data/campusConfig';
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
    userHasBid: Boolean(currentUid && docData.highestBidderUid === currentUid),
  };
}

/**
 * Subscribes to live user-only open auctions in Firestore (user listings + active user bids on generated lots).
 */
export function subscribeOpenTransferAuctions(
  onUpdate: (docs: SharedAuctionDoc[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, 'transferAuctions'),
    where('status', '==', 'open'),
    limit(40)
  );

  return onSnapshot(
    q,
    (snap) => {
      const items: SharedAuctionDoc[] = [];
      snap.forEach((docSnap) => {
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
            playerPosition: (['GK', 'DEF', 'MID', 'FWD'].includes(d.playerPosition)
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
          });
        }
      });
      onUpdate(items);
    },
    (err) => {
      if (onError) onError(err);
      try {
        handleFirestoreError(err, OperationType.LIST, 'transferAuctions');
      } catch {
        // Non-fatal fallback to local cycle lots
      }
    }
  );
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

/**
 * Places a real-user bid in Firestore so other human managers see it live and can compete.
 */
export async function placeSharedAuctionBid(params: {
  user: User;
  club: Club;
  lot: TransferTarget;
  bidAmount: number;
}): Promise<boolean> {
  const { user, club, lot, bidAmount } = params;
  const lotId = sanitizeId(lot.id);
  const ref = doc(db, 'transferAuctions', lotId);
  const cleanBid = Math.max(50_000, Math.min(1_400_000_000, Math.round(bidAmount / 25_000) * 25_000));

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      if (existingData.status !== 'open') return false;
      if (existingData.sellerUid === user.uid) return false;
      const prevBidCount = Number(existingData.bidCount) || 0;
      const minRequired =
        prevBidCount === 0
          ? Number(existingData.askingPrice) || cleanBid
          : (Number(existingData.currentBid) || 0) + (Number(existingData.minIncrement) || 50_000);
      const finalBid = Math.max(cleanBid, minRequired);

      await updateDoc(ref, {
        currentBid: finalBid,
        highestBidder: club.name.slice(0, 80),
        highestBidderUid: user.uid,
        bidCount: prevBidCount + 1,
        updatedAt: serverTimestamp(),
      });
      return true;
    }

    // First human user to bid on a generated 4-minute lot -> claim & publish it so all users can counter-bid!
    const cycle = getAuctionCycleInfo();
    const estVal = Math.max(50_000, Math.min(499_000_000, Math.round((lot.estimatedValue ?? lot.player.value) / 25_000) * 25_000));
    const ask = Math.max(50_000, Math.min(999_000_000, Math.round(lot.askingPrice / 25_000) * 25_000));
    const minInc = Math.max(50_000, Math.min(25_000_000, Math.round(lot.minIncrement / 25_000) * 25_000));

    await setDoc(ref, {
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
      currentBid: Math.max(ask, cleanBid),
      minIncrement: minInc,
      highestBidder: club.name.slice(0, 80),
      highestBidderUid: user.uid,
      bidCount: 1,
      endsAtMs: lot.endsAtMs ?? cycle.endsAtMs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.WRITE, `transferAuctions/${lotId}`);
    } catch {
      // Allow graceful local fallback
    }
    return false;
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
