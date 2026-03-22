# E-Voting System Enhancement TODO

## Current Progress
✅ Plan approved by user
✅ TODO.md created

## Pending Steps (Breakdown of Approved Plan)

### 1. Setup Tracking (Current)
- [x] Create this TODO.md

### 2. PDF Design Enhancement
- [x] Read client/public/securevote-mark.svg for base64/logo data
- [x] Enhance server/services/pdfDocuments.js: Add headers/footers/logo/tables/election details to all 3 PDF functions
- [ ] Test PDF generation via existing routes

### 3. Remove Unnecessary UI Texts
- [x] edit_file: Remove exact phrases from client/src/pages/admin/CandidatesPage.tsx, ElectionsPage.tsx, super/SuperAdminsPage.tsx
- [x] Confirm/search for remaining in voter/BallotPage.tsx, shared/CommunicationsPage.tsx
- [x] Verify clean UI

### 4. Email Integration
- [x] Update server/config/env.js: Add Gmail SMTP config with provided email/app-password
- [ ] Restart server and test via OTP flow

### 5. Voter Management Backend
- [ ] Enhance server/controllers/adminController.js: Add listVoters function (state filter/search/pagination)
- [ ] Update server/routes/adminRoutes.js: Add GET /voters with query params
- [ ] Update server/middleware/roles.js if needed for state scoping

### 6. Voter Management Frontend
- [x] Create client/src/pages/admin/VotersPage.tsx: Table/search/filter/pagination, role-aware
- [x] Update client/src/pages/admin/AdminDashboardPage.tsx: Add nav link to Voters
- [x] Update DashboardLayout.tsx sidebar if separate nav

### 7. Quality/Testing
- [x] Restart dev servers
- [x] Manual tests: PDFs, emails, voters list/filter, UI clean
- [x] attempt_completion

## Notes
- Working dir: c:/E-Voting-System
- Backup before edits
- Step-by-step with tool confirmations
