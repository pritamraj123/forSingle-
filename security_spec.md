# Security Specification & Payload-First TDD (`Hey Bhagwan, Utha Le 😂`)

## 1. Data Invariants
1. **Strict PII Isolation**: `users_private/{uid}` (email, fullName, age, role) is readable/listable ONLY by the owner (`request.auth.uid == uid`) or a verified admin. `users_public/{uid}` never contains email, fullName, or age.
2. **18+ Adult Gate**: `users_private/{uid}` enforces `age is number && age >= 18 && age <= 110` and `acceptedGuidelines == true`.
3. **Prevent Self-Assigned Admin Role**: Creating `users_private/{uid}` requires `role == 'member'` (unless caller is already a verified admin). Updating `users_private/{uid}` cannot change `role`, `uid`, or `createdAt`.
4. **Ban Enforcement**: Only admins may modify `users_public/{uid}.isBanned`. Banned users (`isBanned == true`) are blocked from creating posts, comments, reactions, confessions, or reports.
5. **True Anonymous Confessions**: `confessions/{confessionId}` has zero author fields; `confession_authors/{confessionId}` stores `authorId` strictly readable only by admins and created atomically in the same batch (`existsAfter`).
6. **Tamper-Proof Counters**: Post and confession reaction counts (`likeCount`, `cryCount`, `laughCount`) may only change by `[-1, +1]` per atomic reaction write, and `stats/global` may only increment by `+1` atomically on registration/post/confession creation.
7. **Temporal Integrity & Path ID Guard**: Every document enforces `isValidId()` on document IDs and `request.time` on `createdAt`/`updatedAt`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Underage Registration**: `users_private/{uid}` with `age: 16` -> Denied by `age >= 18`.
2. **Self-Privilege Escalation**: `users_private/{uid}` with `role: 'admin'` by non-admin -> Denied by `role == 'member'`.
3. **PII Scraping**: Non-owner `get`/`list` on `users_private` -> Denied by `isOwner(userId) || isAdmin()`.
4. **Unverified Email Spoofing**: Admin request with `email: 'pritamrajsl21@gmail.com'` and `email_verified: false` -> Denied by `request.auth.token.email_verified == true`.
5. **Shadow / Ghost Field Injection**: `posts/{postId}` with extra `{ isVerified: true }` -> Denied by `keys().hasOnly(...)`.
6. **Self-Unban Attack**: Banned user updates `users_public/{uid}` with `{ isBanned: false }` -> Denied by `affectedKeys().hasOnly(['nickname', 'city', 'relationshipStatus', 'sadDialogue', 'avatarId', 'updatedAt'])`.
7. **Author Spoofing on Post**: `posts/{postId}` with `authorId: 'someone_else'` -> Denied by `authorId == request.auth.uid`.
8. **Reaction Counter Inflation**: `posts/{postId}` update setting `likeCount: 99999` -> Denied by `[-1, +1]` delta and `existsAfter` check.
9. **Banned User Posting**: User with `users_public/{uid}.isBanned == true` creates `posts/{postId}` -> Denied by `isNotBanned()`.
10. **Anonymous Confession Deanonymization**: Non-admin reads `confession_authors/{id}` -> Denied by `allow read: if isAdmin()`.
11. **Report Query Scraping**: Non-admin queries `reports` without `where('reporterId', '==', uid)` -> Denied by `resource.data.reporterId == request.auth.uid || isAdmin()`.
12. **Resource Poisoning via Giant ID**: Create document with 1500-char ID or invalid characters -> Denied by `isValidId()`.
