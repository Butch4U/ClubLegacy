# Club Legacy Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Private user emails and account metadata live exclusively in `/users/{userId}` and can only be read/written by the owner (`request.auth.uid == userId`) or a verified admin (`devilz4thewin@gmail.com`, internal test admin `laux89@gmail.com` with `email_verified == true`, or `/admins/{uid}`).
2. **Non-PII Public Profiles & Owner-Bound Friend Codes**: `/publicProfiles/{userId}` and `/friendCodes/{code}` contain zero email/phone/PII fields and only allow direct `get` lookups (never blanket `list`). Creating `/friendCodes/{code}` requires `getAfter(/users/{uid}).data.friendCode == code` so users cannot squat another player's code.
3. **Canonical Pair-ID Friend & Block Integrity**: A friend request (`fromUid`, `toUid`) must use canonical `requestId == makePairId(fromUid, toUid)`, target an existing `/publicProfiles/{toUid}`, start in `status == 'pending'`, and only `toUid` may transition `pending -> accepted | declined`. `/userBlocks/{pairId}` enforces the same canonical `pairId`, making `!isPairBlocked(pairId)` unbypassable.
4. **Master Gate & Atomic Chat Security**: `/chats/{chatId}` enforces canonical `chatId == participantA + '_' + participantB` (`participantA < participantB`) and requires `getAfter(/friendRequests/{chatId}).data.status == 'accepted'`. Every read on `/chats/{chatId}/messages/{messageId}` verifies chat membership via `get()`; every message `create` verifies via `getAfter(/chats/{chatId})` that the parent chat room's `lastSenderUid` and `updatedAt` were atomically updated in the same batch.
5. **Support Ticket & Audit Isolation**: `/supportTickets/{ticketId}`, `/purchaseReceipts/{receiptId}`, `/adRewardLogs/{logId}`, and `/safetyReports/{reportId}` enforce strict owner-or-verified-admin read/list access; tickets and safety reports are only updated/resolved by a verified admin.
6. **Temporal & ID Integrity**: All document IDs are validated with `^[a-zA-Z0-9_\-]+$` (<=128 chars), all strings have explicit `.size()` caps, and `createdAt`/`updatedAt` strictly match `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Shadow Field Injection on `/users/{uid}`**: Adding `isAdmin: true` to a user profile create/update payload.
2. **PII Cross-Read on `/users/{otherUid}`**: Authenticated non-admin attempting `get` on another user's private profile.
3. **Unverified Admin Email Spoof**: User with `email: 'laux89@gmail.com'` or `'devilz4thewin@gmail.com'` and `email_verified: false` reading `/supportTickets`.
4. **Blanket List Scraping on `/publicProfiles`**: Calling `list` on `/publicProfiles` or `/friendCodes`.
5. **Friend Code Squatting**: Creating `/friendCodes/CLOTHER1` when `users/{uid}.friendCode` is `CLMINE01`.
6. **Block-Bypass via Non-Canonical Pair ID**: Creating `/friendRequests/random_id_123` to evade `/userBlocks/{uidA}_{uidB}`.
7. **Self-Accepting or Re-Mutating Friend Request**: Sender (`fromUid`) attempting to accept, or mutating an `accepted`/`declined` request back to `pending`.
8. **Orphaned Friend Request**: Creating a friend request targeting a non-existent `toUid` profile.
9. **Unauthorized Chat Creation**: Creating `/chats/{chatId}` before `/friendRequests/{chatId}` has `status == 'accepted'`.
10. **Non-Participant or Non-Atomic Chat Message Injection**: Outsider UID reading/writing `/chats/{chatId}/messages/{msgId}`, or a participant writing a message without atomically updating `/chats/{chatId}` in the same batch.
11. **Timestamp Forgery**: Submitting a backdated client timestamp for `createdAt` instead of `serverTimestamp()` (`request.time`).
12. **Resource Exhaustion / Value Poisoning**: Sending a 20KB `text` payload in `/chats/{chatId}/messages/{msgId}` or an invalid `1.5KB` document ID.
