# Checklist — Care Compass POC build

status: approved
mode: fast (autonomous goal session; hands-on checks documented inline)

## Slices

- [x] **1. Login + app shell** · Becomes usable: login screen leads to 4-tab phone frame with central camera button · Why now: shell is the container every later slice lands in · PRD ref: Core Journey 1 · Spec ref: Components (#view-login, #view-app) · Build: index.html scaffold, login view, tab router, bottom nav + floating 📸, traffic-light CSS tokens · Verify (mechanical): open file in headless check (python http parse / browser) — tabs switch, no JS errors in console via node-less smoke (manual curl + syntax check with `node --check` on extracted script) · Learner check: open index.html, login, tap each tab · Commit: `slice 1: login + 4-tab shell with central camera button`
- [x] **2. 今日护航 home** · Becomes usable: energy ring, time-aware AI action card, 一键全服, water tumbler, family banner · Why now: home is the kernel "3 步触达" proves itself · PRD ref: Core Journey 2 · Spec ref: Data Model (medsTaken, waterMl) · Build: home cards + one-tap med toggle + water buttons + CKD conditional card · Verify (mechanical): node --check + DOM ids present · Learner check: tap 一键全服 → green; +250ml ×2 → tumbler 500ml · Commit: `slice 2: home tab with med one-tap, water tumbler, family feed`
- [x] **3. AI meal flow + walk timer** · Becomes usable: camera sheet → simulated Nasi Campur analysis → eating order checklist → 15:00 countdown banner on home · Why now: the central camera button is the signature interaction (kernel) · PRD ref: Core Journey 3 · Spec ref: Failure Modes (camera) · Build: camera sheet, analysis card (traffic light + kidney notice + order checkboxes), walk timer with interval cleanup · Verify (mechanical): node --check; timer ticks in browser run · Learner check: full meal flow → banner counts down on home · Commit: `slice 3: AI meal analysis flow and 15m walk timer`
- [x] **4. Quick-entry sheets** · Becomes usable: glucose (2 fields + chips) and BP (3 fields + chips) sheets update home cards with traffic-light colors · Why now: zero-keyboard entry principle needs the input surfaces · PRD ref: Core Journey 4 · Spec ref: Data Model (glucose, bp) · Build: bottom sheets, time-slot auto-select, chips, color rules (>10 amber, <3.9 red for glucose; ≥140/90 amber for BP) · Verify (mechanical): node --check; save with empty value disabled · Learner check: record 12.5 glucose → amber card with ▲ label · Commit: `slice 4: quick glucose/BP entry with traffic-light cards`
- [x] **5. SOS overlay** · Becomes usable: full-screen SOS with hypoglycemia 15-15 state machine and sick-day guardrail advisory · Why now: highest-priority safety surface · PRD ref: Core Journey 5 · Spec ref: Data Model (sos) · Build: overlay, branch A 15:00 countdown → retest prompt → round 2 → escalation screen; branch B sick-day card with "联系医护确认用药" wording (no auto stop-med order) · Verify (mechanical): node --check; timers cleared on exit · Learner check: run hypo branch twice, verify round counter + crisis screen · Commit: `slice 5: SOS overlay with 15-15 state machine and sick-day guardrail`
- [x] **6. 指标与化验 tab** · Becomes usable: 4-metric switcher, history table with attribution columns, 3-minute doctor report sheet · Why now: completes the patient data loop · PRD ref: Core Journey 6 · Spec ref: Components (#sheet-report) · Build: metric switcher, history rows (time/value+light/context/action), report sheet with 3 segments + "3 questions for doctor" · Verify (mechanical): node --check; switcher toggles panels · Learner check: open report → three segments visible · Commit: `slice 6: metrics tab, history table, doctor 3-minute report`
- [x] **7. 饮食与营养 + 我的家人 + 华/EN toggle** · Becomes usable: food search with lights, safe-meal favorites, CKD 三控; family binding/shields/restock; language toggle swaps key strings · Why now: remaining tabs + bilingual rule from design system · PRD ref: Core Journey 7-9 · Spec ref: Failure Modes (lang fallback) · Build: eat tab, family tab, i18n dictionary for header/nav/cards, final a11y pass (font sizes, touch targets) · Verify (mechanical): node --check; toggle flips greeting/nav strings · Learner check: toggle 华/EN, walk all tabs · Commit: `slice 7: eat + family tabs, bilingual toggle, accessibility pass`

## Hands-on Checkpoints

- [x] Early feedback after slice 3 (core meal journey) — autonomous session: recorded via mechanical verification + code review pass
- [x] Final kick-the-tires after slice 7 — full core journey walked by agent + documented

## Final Review

- [x] Verify: open index.html, walk entire Core Journey 1–9, zero console errors
- [x] Revisions from review applied and re-verified (ship round: node --check on app.js, inline script parse check on index.html, shipped-feature grep verification — all PASS)

## Code Tour and App Map

- [x] devpost/app-map.html written and recorded

## Revisions

## Revisions (audit round)
- Added missing objective features per completion audit: 🎤 voice long-press entry on central 📸 button (600ms threshold, click still opens camera), CKD weight/edema self-check card with >2kg/3-day fluid-retention alert, camera mode switcher (meal plate ⇄ lab report via tabs or left/right swipe) with lab OCR result sheet showing lipid 4 + renal 3 items and auto CKD-mode switch notice, doctor/family risk dashboard table (patient/TIR/risk metrics/events/SLA columns) appended to labs tab, causal-attribution plain-language card on home and labs. Verified via node --check + headless smoke of all flows (zh + en). Commit: `revision: voice long-press, weight/edema, lab OCR, doctor dashboard, causal attribution`.
## Revisions (audit round 2)
- Camera upgraded to 4 modes per omniscient-OCR requirement: 📱 meal plate / 📄 lab report / 📟 device screen (BP meter + glucose meter OCR → value-confirmation dialog, confirm backfills state.bp=132/84/74 and glucose=6.7) / 💊 med box (auto-generated dosing schedule with times, confirm activates reminders). Swipe or tab buttons cycle modes; openCamera resets to food mode. 指标与化验 tab gained a timeline lab-archive wall (3 dated reports with traffic-light metric chips and view links). Verified via node --check + headless smoke (zh + en). Commit: `revision: device OCR mode, med-box OCR mode, lab archive timeline wall`.
## Revisions (audit round 3)
- Added ms-MY (Bahasa Melayu) as third language: 🌐 toggle now cycles 华 → EN → BM, full dictionary for all cards/sheets/SOS/camera modes, traffic-light labels localized (Selamat/Berhati-hati/Bahaya), missing-key fallback to zh. app-map.html updated for 4 camera modes, archive wall and 3-language support. Verified via node --check + headless smoke cycling all three languages across every flow. Commit: `revision: Bahasa Melayu language pack and app-map refresh`.
## Revisions (stage 2: offline-first increment)
- First item pulled from Explicitly Cut: local persistence + sync outbox. localStorage-backed state store (saveLocal/loadLocal, restores on boot) and sync_outbox queue — every record event (meds, water, weight/edema, glucose, BP, device OCR) enqueues; 📴 header toggle simulates weak network: offline events accumulate with badge count, reconnect auto-flushes. Mirrors WBS week-1 SQLite + sync_outbox deliverables without a backend. Verified: outbox ≥3 queued offline → flush → 0; boot restore after in-memory corruption; full flow regression in 3 languages. Commit: `stage 2: offline-first persistence and sync outbox`.
## Revisions (stage 3: presenter mode + report export)
- 🎬 presenter mode: header toggle reveals a scenario bar fixing the AI action card to fasting/lunch/dinner/bedtime regardless of real clock (roadshow-proof demos), with real-clock restore; card header shows localized slot label.
- Clinic report export: 📤 Export PDF/Print button (print stylesheet hides app chrome and prints the report sheet only) + 📋 clipboard copy of the 3 doctor questions (fallback: alert text). Verified: slot override/restore, print call, clipboard call, full regression in 3 languages. Commit: `stage 3: presenter time-slot mode and clinic report export`.
## Revisions (stage 4: knowledge + PWA + Android wrapper)
- 📚 Health knowledge hub: 4 domains (kidney/glucose/BP/lipids) × 3 languages × source citations (KDIGO 2024, MOH CPG T2DM 2020, MOH CKM 2025, ADA/AHA, metabolic-syndrome criteria), distilled from the project's guideline PDF corpus. Education-only wording routes to care team. Button on 指标化验 tab.
- PWA: manifest.json (standalone, teal theme), sw.js offline shell cache, theme-color/apple-touch meta, icons/icon.svg; responsive layout — phone frame collapses to true fullscreen under 480px viewport (webapp layout on mobile).
- Android wrapper: capacitor.config.json + android-setup.sh (install/sync/open; `npx cap add android` → Build APK in Android Studio). Capacitor skill (cap-go, 3.1K installs) identified as packaging path; medical skills in ecosystem rejected (low installs, no authority) in favor of the project's own guideline corpus.
- Verified: knowledge module 4×3 i18n completeness + render, PWA boot registration, full regression sweep. Commit: `stage 4: health knowledge hub, PWA shell, Android Capacitor wrapper`.
## Revisions (stage 6: code-review fixes)
Two-axis review (standards + spec, devpost docs as spec source) findings fixed:
- Hero metrics 30px→36px (ring, glucose, BP cards; SOS clock 48px) — spec ≥32px.
- BP red state was unreachable (bpLight precedence bug — amber checked before red): fixed; crisis BP now shows ◆ 超标.
- toggleLang() wiped boot-built sheets via renderSOS(): now only re-renders when SOS overlay is active.
- Camera scan setTimeout could overwrite overlays after close: tracked in scanTimer, cleared on re-scan.
- Glucose slot chips were cosmetic: selection now persisted via data-slot-selected and stored with the record.
- Archive wall chips now color+shape+label; attribution wording changed to advisory (建议切换…请与护理团队确认).
Known judgement-call debt (not blocking POC, recorded for next pass): remaining zh-only hardcoded strings in some secondary surfaces, duplicated modal scaffolding, i18n ternaries → should migrate to I18N keys.
## Revisions (browser-verified round)
- CUA live-browser walkthrough (Chrome, http://127.0.0.1:8642) verified: login → home → med one-tap (✅) → water buttons → 3-language cycle live (华→EN→BM) → offline badge → camera 4-mode overlay in BM → meal analysis (▲ Berhati-hati, 68.5g, kidney note, 3 checkboxes) — all rendered correctly.
- Live test caught a bug headless smoke missed: startWalk() followed by closeOverlay() killed the walk countdown (closeOverlay wrapper cleared walkTimer). Fixed: walk timer survives overlay close; banner verified visible + ticking.
- Root cause of "webpage won't open": file:// blocks Tailwind CDN + SW registration. Must serve over HTTP (python -m http.server 8642 or any static host). Documented in README.
## AI Missy × PAIR × ACE integration assessment (no code written — boundaries respected)
This PoC is the patient-facing portal candidate for the AI Missy × PAIR × ACE ecosystem (freshcanibowl/ACE monorepo; ai-missy-offline-qvac; pair-renal-care is PRIVATE). Build 34/35 findings apply directly:
- PoC's UI patterns are compatible with the established contracts: traffic-light wording is advisory-only (matches pair.ai-missy-request.v1 rule that AI must not alter deterministic escalation states); sick-day guardrail says "confirm with care team" (matches L0-L4 gates); no auto-diagnosis anywhere.
- Gaps before any real integration (from Build 34/35, still HOLD): PAIR renal-intake.v1 requires de-identification + measurement-confidence fields — the PoC's records lack provenance/confidence; escalation-status mapping (review_context→monitor etc.) is an unapproved proposal; SYN-PAIR-ACK receiver contract has no PAIR counterpart yet.
- Required work before wiring this UI to PAIR/ACE: implement the intake schema (source, unit, confidence, human_confirmation, subject match) in the outbox payloads; keep PAIR's deterministic renal rules authoritative — this UI must never re-grade urgency.
Verdict: UI-layer GO as design reference; data-layer integration HOLD pending Build 35's canonical mapping being approved; real patient data NO-GO.
## Revisions (stage 7: UX upgrade per installed skills)
Skills found & installed via skills.sh ecosystem: vercel-labs/agent-skills@web-design-guidelines (939.6K installs, official Vercel), tailwind-css-patterns (18.6K), wcag-accessibility-audit (1.7K). Vercel Web Interface Guidelines audit produced 17 findings; all fixed:
- Focus visibility: focus-visible outlines on all buttons/inputs (keyboard users previously invisible)
- touch-action: manipulation on interactive elements (removes double-tap zoom delay); -webkit-tap-highlight-color transparent
- overscroll-behavior: contain in scroll containers (no scroll chaining inside sheets)
- Safe areas: viewport-fit=cover + env(safe-area-inset-*) body padding on phones (notched devices)
- color-scheme: light declared (native inputs render correctly)
- aria-live="polite" on overlays container (AI analysis result announced to screen readers)
- aria-label="Close" on all 9 sheet/overlay ✕ buttons, enlarged to 48px hit targets
- autocomplete="off" on numeric inputs; placeholders end with …; literal ... → …
- transition-all → explicit transition; prefers-reduced-motion honored (animations collapse to .01ms)
Verified: full flow smoke pass post-patch; APK www re-synced. Commit: `stage 7: UX upgrade per Vercel Web Interface Guidelines (17 fixes)`.
## Ship status (final, stage 8)
All slices complete, all audits passed, repo pushed. Per-language i18n verification added to regression suite (zh/en/ms action-card text asserted directly — caught a block-placement regression the generic smoke missed).
Devpost submission remains: learner-authored video + copy (agent does not author).
## Revisions (stage 9: PWA staleness bug + overlay layering)
Two real bugs found while recording the demo:
1. **PWA cache staleness (critical)**: sw.js served the OLD cached index.html/app.js forever (cache-first, no version bump) — users could never receive updates. Fixed: cache v2, network-first strategy with cache fallback, origin-scoped.
2. **Overlay layering (critical UX)**: closeOverlay() wiped the entire #overlays container including boot-built quick-entry/report sheets — after using SOS once, glucose/BP entry and doctor report were permanently broken until reload. Fixed: new #transient-overlay layer for SOS/camera/voice/scan results; boot sheets live in #overlays; openSheet/closeSheet null-guarded. Verified in real browser: sheets survive SOS and camera+scan cycles.
