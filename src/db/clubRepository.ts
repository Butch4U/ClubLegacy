import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { billingReceipts, clubs, safetyIncidents, users } from './schema.ts';

export interface UpsertClubInput {
  careerId: string;
  clubName: string;
  countryId: string;
  leagueKey: string;
  season: number;
  currentRound: number;
  ovr: number;
  budget: number;
  encryptedState?: string | null;
}

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  displayName?: string;
  friendCode?: string | null;
  language?: string;
}) {
  const safeDisplayName = (params.displayName?.trim() || 'Manager').slice(0, 75);
  const safeLanguage = (params.language?.trim() || 'en').slice(0, 12);
  const safeEmail = params.email.trim().slice(0, 190);
  const safeFriendCode = params.friendCode?.trim().slice(0, 24) || null;

  try {
    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: safeEmail,
        displayName: safeDisplayName,
        friendCode: safeFriendCode,
        language: safeLanguage,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: safeEmail,
          displayName: safeDisplayName,
          language: safeLanguage,
          ...(safeFriendCode ? { friendCode: safeFriendCode } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getClubsForFirebaseUid(uid: string) {
  try {
    return await db
      .select({
        id: clubs.id,
        careerId: clubs.careerId,
        clubName: clubs.clubName,
        countryId: clubs.countryId,
        leagueKey: clubs.leagueKey,
        season: clubs.season,
        currentRound: clubs.currentRound,
        ovr: clubs.ovr,
        budget: clubs.budget,
        encryptedState: clubs.encryptedState,
        updatedAt: clubs.updatedAt,
      })
      .from(clubs)
      .innerJoin(users, eq(clubs.userId, users.id))
      .where(eq(users.uid, uid));
  } catch (error) {
    console.error('Database club lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertClubForFirebaseUid(
  uid: string,
  email: string,
  input: UpsertClubInput
) {
  try {
    const userRow = await getOrCreateUser({ uid, email });
    const result = await db
      .insert(clubs)
      .values({
        userId: userRow.id,
        careerId: input.careerId.slice(0, 128),
        clubName: input.clubName.slice(0, 80),
        countryId: input.countryId.slice(0, 40),
        leagueKey: input.leagueKey.slice(0, 40),
        season: Math.max(1, Math.round(input.season)),
        currentRound: Math.max(1, Math.round(input.currentRound)),
        ovr: Math.max(1, Math.min(120, Math.round(input.ovr))),
        budget: Math.round(input.budget),
        encryptedState: input.encryptedState ?? null,
      })
      .onConflictDoUpdate({
        target: [clubs.userId, clubs.careerId],
        set: {
          clubName: input.clubName.slice(0, 80),
          countryId: input.countryId.slice(0, 40),
          leagueKey: input.leagueKey.slice(0, 40),
          season: Math.max(1, Math.round(input.season)),
          currentRound: Math.max(1, Math.round(input.currentRound)),
          ovr: Math.max(1, Math.min(120, Math.round(input.ovr))),
          budget: Math.round(input.budget),
          ...(input.encryptedState !== undefined
            ? { encryptedState: input.encryptedState }
            : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database club upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteUserClubsOnly(uid: string): Promise<void> {
  try {
    const found = await db.select({ id: users.id }).from(users).where(eq(users.uid, uid)).limit(1);
    if (!found[0]) return;
    await db.delete(clubs).where(eq(clubs.userId, found[0].id));
  } catch (error) {
    console.error('Database user data deletion failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteUserAccountRecord(uid: string): Promise<void> {
  try {
    await db.delete(users).where(eq(users.uid, uid));
  } catch (error) {
    console.error('Database account deletion failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function hasBillingReceiptHash(orderTokenHash: string): Promise<boolean> {
  try {
    const found = await db
      .select({ id: billingReceipts.id })
      .from(billingReceipts)
      .where(eq(billingReceipts.orderTokenHash, orderTokenHash))
      .limit(1);
    return found.length > 0;
  } catch (error) {
    console.error('Database billing receipt check failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function recordBillingReceipt(params: {
  provider: string;
  productId: string;
  orderTokenHash: string;
  priceEur: string;
}) {
  try {
    await db
      .insert(billingReceipts)
      .values({
        provider: params.provider.slice(0, 40),
        productId: params.productId.slice(0, 64),
        orderTokenHash: params.orderTokenHash.slice(0, 128),
        priceEur: params.priceEur.slice(0, 24),
      })
      .onConflictDoNothing({ target: billingReceipts.orderTokenHash });
  } catch (error) {
    console.error('Database billing receipt insert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function recordSafetyIncident(params: {
  incidentId: string;
  incidentType: string;
  category: string;
  reporterUid?: string;
  offenderUid: string;
  strikeCount?: number;
  deliveryStatus: string;
}) {
  try {
    await db
      .insert(safetyIncidents)
      .values({
        incidentId: params.incidentId.slice(0, 80),
        incidentType: params.incidentType.slice(0, 60),
        category: params.category.slice(0, 80),
        reporterUid: params.reporterUid?.slice(0, 128) || null,
        offenderUid: params.offenderUid.slice(0, 128),
        strikeCount: params.strikeCount ?? 0,
        deliveryStatus: params.deliveryStatus.slice(0, 32),
      })
      .onConflictDoNothing({ target: safetyIncidents.incidentId });
  } catch (error) {
    console.error('Database safety incident insert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
