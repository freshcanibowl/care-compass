# PRD — Care Compass · 智能护航 ("四高一肾" chronic-care app, POC)

status: approved
source: derived verbatim from the user's goal specification.

## What We're Building

A single-file interactive HTML/Tailwind prototype of the "四高一肾" patient app. The user logs in, lands on 今日护航, and can complete every daily action within 15–30 seconds using zero keyboard input where possible. AI features are simulated but visibly embedded in the five stated touchpoints; clinical safety wording follows the project's L0–L4 gate (AI reminds/records/drafts only — no auto diagnosis, no medication decisions; sick-day guardrail advises contacting the care team).

## Core Journey (sequencing backbone)

1. Login → choose patient role → land on 今日护航 (energy ring 82%, family feed, time-aware AI action card).
2. Tap 💊 一键全服 → meds turn green ✅; tap 💧 water +250ml → tumbler fills (CKD card).
3. Tap central 📸 camera button → meal analysis result (simulated: traffic-light banner, carb estimate, CKD kidney notice, eating order checklist) → tap ⏱️ 15m walk → countdown banner appears on home.
4. Tap a vitals card → quick-entry sheet: glucose (value + auto time-slot, chips) or BP (3 fields, chips) → save updates card color via traffic-light rules.
5. Tap 🚨 SOS → overlay with two branches: hypoglycemia 15-15 countdown state machine; sick-day mode with drug-guardrail advisory card (contact care team wording).
6. 指标与化验 tab → 4-dimension switcher, history table with attribution columns, 👨‍⚕️ 3-minute report view (simulated summary + 3 questions for the doctor).
7. 饮食与营养 tab → search box with red/green local foods, "闭眼吃" safe-meal favorites, CKD 三控 dashboard (toggleable).
8. 我的家人 tab → binding code, ABCDE shields, restock card.
9. Language toggle 华/EN in header.

## Acceptance criteria

- All sections/buttons from the goal's Sections 一 & 二 exist and are reachable in ≤3 steps from login.
- Every entry form ≤2 required fields; chips are tap-only; water entry is +150/+250 taps only.
- Traffic-light states always pair color + shape/symbol + text label (colorblind-safe rule).
- SOS hypoglycemia flow runs a working 15:00 countdown and "re-test → still low → next round" logic (simulated with demo controls).
- Doctor report view shows the three stated segments (达标率, 时段波动, 危机与依从性).
- Base body text ≥16px, hero metrics ≥32px.

## Out of scope

Real inference, backend, devices, exports, notifications — simulated UI only (see scope.md Explicitly Cut).
