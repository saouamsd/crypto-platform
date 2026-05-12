# TODO - Crash + Wheel Security Upgrade (Production)

## Phase 1: Repo understanding + plan confirmation
- [x] Read current Crash + Wheel APIs and identify security gaps
- [x] Confirm anti-bot wrapper exists but is not integrated into game routes
- [x] Approve 2-step Crash flow (start -> cashout) and Wheel hardening

## Phase 2: Implement helpers
- [ ] Create `lib/gameSecurity/random.js` (CSPRNG crash point + weighted wheel sampler)
- [ ] Create `lib/gameSecurity/rateLimit.js` (cooldown + rate limit checks + Supabase logging hooks)
- [ ] Create `lib/gameSecurity/validators.js` (bet validation, UUID validation, cashout request schema)

## Phase 3: Database schema (Supabase SQL)
- [ ] Add tables: `crash_games`, `wheel_games`, `user_game_stats`
- [ ] Ensure `security_logs` supports new action names / analytics filtering (extend if required)

## Phase 4: Crash API (2-step)
- [ ] Add `app/api/crash/start/route.js`
  - [ ] Validate input + user + bet bounds
  - [ ] Enforce cooldown + rate limit per IP/user
  - [ ] Generate server-only `crash_point` using CSPRNG
  - [ ] Create `crash_games` session row (`status='started'`)
  - [ ] Deduct bet immediately before starting (atomic update)
  - [ ] Return `session_token` and `started_at`
- [ ] Add `app/api/crash/cashout/route.js`
  - [ ] Require `session_token`
  - [ ] Replay protection: accept only once
  - [ ] Compute win/lose server-side based on time + crash_point
  - [ ] Update balance atomically and update session to `status='cashed_out'`
  - [ ] Write analytics + security logs

- [ ] Update legacy `app/api/crash/play/route.js`
  - [ ] Either remove logic or transform to call start/cashout OR return 410/400 with migration guidance

## Phase 5: Wheel API
- [ ] Update `app/api/wheel/spin/route.js`
  - [ ] Enforce cooldown (30s per user) server-side
  - [ ] Integrate anti-bot wrapper
  - [ ] Use weighted random distribution exactly as specified
  - [ ] Generate `wheel_games` row with reward/result and timestamps
  - [ ] Update balance atomically
  - [ ] Write analytics + security logs

## Phase 6: Admin/analytics readiness
- [ ] Ensure `user_game_stats` fields exist and are updated consistently
- [ ] (Optional) Create views for admin dashboard reporting

## Phase 7: Testing
- [ ] Run build/lint
- [ ] Smoke test endpoints for replay/cooldown/rate limit behavior

