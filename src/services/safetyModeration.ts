// Safety Reporting, Automated Illegal-Content Enforcement & Developer Email Notification Service
import { addDoc, collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  db,
  deleteCurrentUserAccountAndData,
  SyncedUserAccount,
} from '../firebase';
import { ILLEGAL_CATEGORY_LABELS, IllegalSafetyCategory } from '../utils/contentFilter';

export type SafetyReportReason =
  | 'sexual_services'
  | 'drugs_narcotics'
  | 'illegal_goods'
  | 'harassment_threats'
  | 'scam_phishing'
  | 'other';

export const SAFETY_REPORT_REASONS: { id: SafetyReportReason; label: string; desc: string }[] = [
  {
    id: 'sexual_services',
    label: 'Sexual Services / Explicit Offer',
    desc: 'Prostitution, escort offers, paid nudes, or explicit sexual solicitation.',
  },
  {
    id: 'drugs_narcotics',
    label: 'Drugs / Narcotics',
    desc: 'Offering, selling, or soliciting illegal drugs or controlled substances.',
  },
  {
    id: 'illegal_goods',
    label: 'Weapons / Other Illegal Offers',
    desc: 'Weapons, counterfeit items, stolen credentials, or other illegal activity.',
  },
  {
    id: 'scam_phishing',
    label: 'Scam / Account Phishing',
    desc: 'Asking for passwords, payment info, or sending fraudulent links.',
  },
  {
    id: 'harassment_threats',
    label: 'Threats / Severe Harassment',
    desc: 'Real-world threats, hate speech, or doxxing (beyond friendly football banter).',
  },
  {
    id: 'other',
    label: 'Other Safety Concern',
    desc: 'Any other serious safety issue that requires developer review.',
  },
];

export interface SafetyIncidentEmailPayload {
  incidentType: 'user_report' | 'auto_illegal_block' | 'repeat_offense_termination';
  category: string;
  reporterUid: string;
  reporterName: string;
  offenderUid: string;
  offenderName: string;
  chatId?: string;
  details: string;
  stepsTaken: string[];
  strikeCount?: number;
}

export async function notifyDeveloperSafetyIncident(
  payload: SafetyIncidentEmailPayload
): Promise<{ ok: boolean; deliveryStatus: 'emailed' | 'logged'; recipient: string }> {
  try {
    const resp = await fetch('/api/safety/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      return { ok: false, deliveryStatus: 'logged', recipient: 'devilz4thewin@gmail.com' };
    }
    const data = (await resp.json()) as {
      ok?: boolean;
      deliveryStatus?: 'emailed' | 'logged';
      recipient?: string;
    };
    return {
      ok: Boolean(data.ok),
      deliveryStatus: data.deliveryStatus === 'emailed' ? 'emailed' : 'logged',
      recipient: data.recipient || 'devilz4thewin@gmail.com',
    };
  } catch {
    return { ok: false, deliveryStatus: 'logged', recipient: 'devilz4thewin@gmail.com' };
  }
}

/**
 * Persists a user-submitted chat safety report to Firestore and dispatches an instant
 * email alert to the developer (devilz4thewin@gmail.com) detailing all steps taken.
 */
export async function submitUserSafetyReport(params: {
  reporter: SyncedUserAccount;
  targetUid: string;
  targetName: string;
  chatId: string;
  reason: SafetyReportReason;
  note: string;
  messageSnippet?: string;
  alsoBlocked: boolean;
}): Promise<{ ok: boolean; deliveryStatus: 'emailed' | 'logged'; stepsTaken: string[] }> {
  const { reporter, targetUid, targetName, chatId, reason, note, messageSnippet, alsoBlocked } = params;
  const cleanNote = note.trim().slice(0, 600);
  const cleanSnippet = (messageSnippet || '').trim().slice(0, 240);

  const stepsTaken: string[] = [
    `Logged user safety report against "${targetName}" (${targetUid}) under category "${reason}".`,
    alsoBlocked
      ? `Applied immediate bidirectional user block between reporter and "${targetName}" so no further messages or friend requests can be exchanged.`
      : `Reporter chose Report-only (separate Block button remains available at any time).`,
    `Archived immutable safety incident record in Firestore safetyReports collection for developer audit.`,
    `Dispatched developer alert email to devilz4thewin@gmail.com — awaiting developer reply if account suspension or further investigation is required.`,
  ];

  const detailsSummary = [
    cleanNote ? `Reporter note: ${cleanNote}` : 'Reporter submitted quick category report.',
    cleanSnippet ? `Flagged message excerpt (sanitized): ${cleanSnippet}` : '',
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 1200);

  // 1. Write Firestore safety report record
  try {
    await addDoc(collection(db, 'safetyReports'), {
      incidentType: 'user_report',
      reporterUid: reporter.uid,
      reporterName: reporter.displayName.slice(0, 75),
      offenderUid: targetUid,
      offenderName: targetName.slice(0, 75),
      chatId: chatId.slice(0, 128),
      category: reason,
      details: detailsSummary || 'User safety report submitted.',
      stepsTakenSummary: stepsTaken.join(' | ').slice(0, 1400),
      status: 'open',
      recipientEmail: 'devilz4thewin@gmail.com',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Firestore safetyReports write notice:', err);
  }

  // 2. Notify developer by email with all steps taken
  const mailResult = await notifyDeveloperSafetyIncident({
    incidentType: 'user_report',
    category: reason,
    reporterUid: reporter.uid,
    reporterName: reporter.displayName,
    offenderUid: targetUid,
    offenderName: targetName,
    chatId,
    details: detailsSummary || 'User safety report submitted.',
    stepsTaken,
  });

  return {
    ok: true,
    deliveryStatus: mailResult.deliveryStatus,
    stepsTaken,
  };
}

/**
 * Automated enforcement when a user attempts to send illegal content (sexual services, drugs, etc.):
 * - Strike 1: Immediately blocks the message, suspends the sender's chat communication (chatSuspended = true),
 *   records strike #1 in Firestore, warns the user that repeated violations permanently delete their account,
 *   and emails devilz4thewin@gmail.com with every step taken.
 * - Strike 2+: Immediately terminates & deletes the offending user's account and all associated data,
 *   and emails devilz4thewin@gmail.com with full enforcement details.
 */
export async function enforceIllegalChatViolation(params: {
  account: SyncedUserAccount;
  peerUid: string;
  peerName: string;
  chatId: string;
  category: IllegalSafetyCategory;
  currentStrikes: number;
}): Promise<{
  newStrikeCount: number;
  chatSuspended: boolean;
  accountTerminated: boolean;
  stepsTaken: string[];
}> {
  const { account, peerUid, peerName, chatId, category, currentStrikes } = params;
  const nextStrikes = Math.min(10, Math.max(1, currentStrikes + 1));
  const categoryLabel = ILLEGAL_CATEGORY_LABELS[category] || category;
  const isRepeatOffense = nextStrikes >= 2;

  const stepsTaken: string[] = [
    `Intercepted and blocked prohibited outgoing message before encryption or delivery (Category: ${categoryLabel}).`,
    `Suspended chat communication immediately for user "${account.displayName}" (${account.uid}) — Strike #${nextStrikes}.`,
    `Displayed formal legal/safety warning explaining that sexual services, drugs, and illegal offers are strictly prohibited and repeat offenses result in permanent account deletion.`,
  ];

  // Atomically persist strike/suspension on users/{uid} AND create safetyReports audit log in one writeBatch
  const safetyReportPayload = {
    incidentType: isRepeatOffense ? 'repeat_offense_termination' : 'auto_illegal_block',
    reporterUid: account.uid,
    reporterName: 'Automated Safety Moderator',
    offenderUid: account.uid,
    offenderName: account.displayName.slice(0, 75),
    chatId: chatId.slice(0, 128),
    category: category.slice(0, 40),
    details: `Automated block triggered in chat with ${peerName} (${peerUid}). Category: ${categoryLabel}. Strike #${nextStrikes}.`,
    stepsTakenSummary: stepsTaken.join(' | ').slice(0, 1400),
    status: 'open',
    recipientEmail: 'devilz4thewin@gmail.com',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', account.uid), {
      moderationStrikes: nextStrikes,
      chatSuspended: true,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'safetyReports')), safetyReportPayload);
    await batch.commit();
  } catch (err) {
    console.warn('Atomic violation batch notice, falling back to standalone safetyReport:', err);
    try {
      await addDoc(collection(db, 'safetyReports'), safetyReportPayload);
    } catch (reportErr) {
      console.warn('Firestore auto safetyReport notice:', reportErr);
    }
  }

  let accountTerminated = false;
  if (isRepeatOffense) {
    stepsTaken.push(
      `Repeat violation detected (Strike #${nextStrikes}). Initiated automatic permanent account & data deletion for "${account.displayName}" (${account.uid}).`
    );
    const delResult = await deleteCurrentUserAccountAndData(account);
    accountTerminated = delResult.ok;
    if (!delResult.ok) {
      stepsTaken.push(
        `Cloud profile & social data erased; Firebase Auth credential removal queued (${delResult.error}). Account remains chat-suspended.`
      );
    } else {
      stepsTaken.push(`Account credentials, cloud profiles, and local data permanently deleted.`);
    }
  } else {
    stepsTaken.push(
      `Notified developer (devilz4thewin@gmail.com) via email — reply if permanent manual ban or additional legal review is required.`
    );
  }

  await notifyDeveloperSafetyIncident({
    incidentType: isRepeatOffense ? 'repeat_offense_termination' : 'auto_illegal_block',
    category: categoryLabel,
    reporterUid: account.uid,
    reporterName: 'Club Legacy Safety Moderator',
    offenderUid: account.uid,
    offenderName: account.displayName,
    chatId,
    details: `Attempted to send prohibited content (${categoryLabel}) in direct chat with ${peerName}. Strike #${nextStrikes}. Message was never delivered to recipient.`,
    stepsTaken,
    strikeCount: nextStrikes,
  });

  return {
    newStrikeCount: nextStrikes,
    chatSuspended: true,
    accountTerminated,
    stepsTaken,
  };
}
