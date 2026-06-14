# Security Specification: Cheque Templates and History Database

## 1. Data Invariants & Zero-Trust Architecture
1. **User Ownership Isolation**: Any customized scanned cheque template or printed history log MUST be strictly belonging to the creating user (`userId == request.auth.uid`).
2. **Read Restrictiveness**: Standard users are only allowed to read/list documents where they are the owner (`resource.data.userId == request.auth.uid`). Default system templates are public templates with empty or preset system UIDs, which are read-only.
3. **Immutable Fields**: `createdAt` and `printedAt` cannot be modified after document creation.
4. **Data Validation Gates**:
   - `backgroundImage` must be limited in length or structurally guarded.
   - All text inputs must be size-constrained to prevent wallet exhausting resource abuse (Denial of Wallet).

## 2. "Dirty Dozen" Vulnerability Payload Tests (Input Boundaries)
Here are twelve potential security attacks on our database rules that must return `PERMISSION_DENIED`:
1. **Unauthenticated Read**: Reading any user's templates while not signed in.
2. **Unauthenticated Write**: Creating a sample template while not signed in.
3. **Template Identity Spoofing**: Signed in as `User_A` but writing a template with `userId: "User_B"`.
4. **History Log Privileges Escalation**: Signed in as `User_A` but editing/updating history logs belonging to `User_B`.
5. **System Template Poisoning**: Attempting to overwrite or delete a system-default template.
6. **Immutable Creation Modification**: Trying to alter the `createdAt` timestamp during an update.
7. **Dangling Orphan Creation**: Creating a printed history document with an invalid or malformed document ID containing SQL Injection payloads or excessively long characters.
8. **Malicious Giant Payloads**: Injecting unbounded fields like fake 2MB user roles or attributes inside template definitions.
9. **Blanket Listing Exploit**: Requesting `getDocs(collection('templates'))` without filtering by `userId === currentUid` to query-scrape other users' datasets.
10. **State Corruption Attempt**: Directly modifying system-computed layouts with strings instead of numbers.
11. **Malicious Date String Payload**: Forcing invalid configurations inside nested layouts.
12. **Self-Elevated Claims Spoof**: Attempting to set an `isAdmin` flag inside a user collection or claim to modify other users' private templates list.

## 3. Recommended Firestore Rules
Below is the Zero-Trust structure mapped for Firestore rules.
