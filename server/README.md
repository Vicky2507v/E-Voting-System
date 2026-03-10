# Server API (Express)

Base URL: `http://localhost:5000`

## Auth

- `POST /api/auth/login` `{ identifier, password }` -> `{ token, user }`
- `POST /api/auth/register` (multipart) -> `{ token, user }`
  - fields: `fullName, email, password, confirmPassword, voterId, state`
  - file (optional): `idProof`
- `POST /api/auth/register-super-admin` `{ fullName, email, password, confirmPassword }` (only when no super-admin exists)
- `POST /api/auth/forgot-password` `{ identifier }`
- `POST /api/auth/reset-password` `{ token, password, confirmPassword }`
- `POST /api/auth/change-password` `{ currentPassword, newPassword, confirmPassword }` (JWT)
- `PATCH /api/auth/profile` `{ fullName?, email?, username?, state? }` (JWT)
- `GET /api/auth/me` (Bearer JWT) -> `{ user }`

## Admin Management (JWT)

- `GET /api/admins` (SUPER_ADMIN)
- `POST /api/admins` (SUPER_ADMIN)
  - fields: `fullName, email, password, state`
- `DELETE /api/admins/:id` (SUPER_ADMIN)
- `GET /api/admins/voters` (ADMIN/SUPER_ADMIN)
- `PUT /api/admins/voters/:id` (ADMIN/SUPER_ADMIN)
- `DELETE /api/admins/voters/:id` (ADMIN/SUPER_ADMIN)

## Elections (JWT)

- `GET /api/elections`
  - **VOTER**: only their `state`
  - **ADMIN**: only assigned `state`
  - **SUPER_ADMIN**: all
- `GET /api/elections/:id` -> `{ election, candidates }`
- `POST /api/elections` (ADMIN/SUPER_ADMIN)
- `PUT /api/elections/:id` (ADMIN/SUPER_ADMIN)
- `POST /api/elections/:id/pause` (ADMIN/SUPER_ADMIN)
- `POST /api/elections/:id/resume` (ADMIN/SUPER_ADMIN)
- `POST /api/elections/:id/end-early` (ADMIN/SUPER_ADMIN)
- `DELETE /api/elections/:id` (ADMIN/SUPER_ADMIN, only if not locked and no candidates)

## Candidates (JWT)

- `GET /api/candidates?electionId=...`
  - **VOTER/ADMIN**: state-filtered automatically
- `POST /api/candidates` (ADMIN/SUPER_ADMIN, multipart)
  - fields: `candidateName, partyName, state, electionId`
  - files: `candidateImage`, `partyLogo`
  - rule: **max 5 candidates per election**
- `PUT /api/candidates/:id` (ADMIN/SUPER_ADMIN, multipart)
- `DELETE /api/candidates/:id` (ADMIN/SUPER_ADMIN)

## Voting (JWT)

- `POST /api/votes/confirm` (VOTER)
  - `{ electionId, candidateId, confirm: true }`
  - rule: **one vote per election** (unique indexes)
  - rule: **state restriction enforced**
- `GET /api/votes/receipt/:receiptId` (JWT; voter can only access own)

## Notifications (JWT)

- `GET /api/notifications`
- `POST /api/notifications/broadcast` (SUPER_ADMIN)
- `POST /api/notifications/:id/read`

## Monitoring (ADMIN/SUPER_ADMIN)

- `GET /api/monitoring/dashboard`
- `GET /api/monitoring/elections/:electionId`
- `GET /api/monitoring/voter-tracker?electionId=...`

## Real-time events (Socket.io)

Admins join room via `join { role }` and receive:

- `vote_cast`
- `election_status`
- `election_created`
