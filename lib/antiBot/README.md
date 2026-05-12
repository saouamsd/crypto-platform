# Anti-Bot System (basic)

This module provides:
- IP extraction (x-forwarded-for)
- Basic device fingerprinting (user-agent + screen_w/screen_h -> sha256)
- Rate limiting per IP+action (5/min)
- Fraud heuristics (multi-register from same IP, repeated bursts)
- Logging into Supabase `security_logs`

Notes:
- To fully enforce fingerprint, the frontend should send `screen_w`/`screen_h` in the body or via headers `x-screen-w`/`x-screen-h`.
- All checks are server-side; never trust frontend `user_id` for security-critical auth (this repo keeps existing behavior but validates format/sanity).

