# Club Legacy Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Private user emails and account metadata live exclusively in `/users/{userId}` and can only be read/written by the owner (`request.auth.uid == userId`) or a verified admin (`devilz4thewin@gmail.com`, internal test admin `laux89@gmail.com` with `email_verified == true`, or `/admins/{uid}`).
2. **Non-PII Public Profiles**: `/publicProfiles/{userId}` and `/friendCodes/{code}` contain zero email/phone/PII fields and only allow direct `get` lookups (never blanket `list`).
3. **Friend Request Integrity**: A friend request (`fromUid`, `toUid`) must be created by `fromUid == request.auth.uid`, target an existing `/publicProfiles/{toUid}`, start in `status == 'pending'`, and only `toUid` may transition `pending -> accepted | declined`. Terminal states (`accepted`, `declined`) cannot be re-mutated.
4. **Master Gate Chat Security**: `/chats/{chatId}` can only be created when `/friendRequests/{chatId}` exists with `status == 'accepted'`. Every read/write on `/chats/{chatId}/messages/{messageId}` checks the parent `/chats/{chatId}` document via `get()` to verify `request.auth.uid` is `participantA` or `participantB`.
5. **Support Ticket Isolation**: `/supportTickets/{ticketId}` may only be created by the authenticated user for themselves (`userId == request.auth.uid`, `status == 'open'`, public developer recipient `devilz4thewin@gmail.com`), read by the creator or a verified admin, and updated/resolved only by a verified admin.
6. **Temporal & ID Integrity**: All document IDs are validated with `^[a-zA-Z0-9_\-]+$` (<=128 chars), all strings have explicit `.size()` caps, and `createdAt`/`updatedAt` strictly match `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Shadow Field Injection on `/users/{uid}`**: Adding `isAdmin: true` to a user profile create/update payload.
2. **PII Cross-Read on `/users/{otherUid}`**: Authenticated non-admin attempting `get` on another user's private profile.
3. **Unverified Admin Email Spoof**: User with `email: 'laux89@gmail.com'` or `'devilz4thewin@gmail.com'` and `email_verified: false` reading `/supportTickets`.
4. **Blanket List Scraping on `/publicProfiles`**: Calling `list` on `/publicProfiles` or `/friendCodes`.
5. **Identity Spoofing on `/friendRequests`**: Creating a friend request with `fromUid` set to another user's UID.
6. **Self-Accepting Friend Request**: Sender (`fromUid`) attempting to update `status` from `pending` to `accepted`.
7. **Terminal State Re-Mutation**: Attempting to update an already `accepted` or `declined` friend request back to `pending`.
8. **Orphaned Friend Request**: Creating a friend request targeting a non-existent `toUid` profile.
9. **Unauthorized Chat Creation**: Creating `/chats/{chatId}` before `/friendRequests/{chatId}` has `status == 'accepted'`.
10. **Non-Participant Chat Message Injection**: Outsider UID attempting to read or create a message under `/chats/{chatId}/messages/{msgId}`.
11. **Timestamp Forgery**: Submitting a backdated client timestamp for `createdAt` instead of `serverTimestamp()` (`request.time`).
12. **Resource Exhaustion / Value Poisoning**: Sending a 20KB `text` payload in `/chats/{chatId}/messages/{msgId}` or an invalid `1.5KB` document ID.
