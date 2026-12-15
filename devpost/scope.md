# Scope — Care Compass · 智能护航 ("四高一肾" chronic-care app)

status: approved
source: derived verbatim from the user's goal specification (sections 一–五); nothing invented.

## The Unique Kernel

An ultra-low-friction chronic-care app for elderly "four highs + one kidney" patients (T2DM, CKD, hypertension, hyperlipidemia) and their family caregivers, built on three principles the user stated explicitly:

1. **3 步触达** — any core action reachable in 3 steps; 4 main tabs + 1 central floating camera button.
2. **零键盘输入优先** — zero-keyboard entry first: one-tap med logging, +150ml/+250ml water buttons, chip tags, camera/OCR/voice instead of typing.
3. **AI 主动喂饭** — AI is invisible and proactive (embedded in 5 touchpoints), never a chat box the user must know how to query.

Distinctiveness vs a hospital HIS or a bookkeeping app: daily patience budget is 15–30 seconds; no record form ever exceeds ~2 required fields; traffic-light colorblind-safe senior typography.

## The POC Boundary

Interactive single-file HTML/Tailwind prototype (desktop/mobile browser), demonstrating:

- Login screen (patient role), then the 4-tab shell: 今日护航 / 饮食与营养 / 指标与化验 / 我的家人.
- Home: 80/20 energy ring, time-aware AI action card, one-tap med box, CKD water tumbler, family feed banner, SOS capsule.
- AI meal analysis result flow (simulated), eating order checkboxes, 15-minute post-meal walk timer.
- Quick metric entry sheets (glucose 2 fields, BP 3 fields, chips), CKD-only water/edema cards (demo toggle).
- Metrics tab: 4-dimension switcher, history flow table with attribution columns, 3-minute doctor report generator (simulated).
- SOS overlay: hypoglycemia 15-15 state machine; sick-day mode with medication-guardrail prompt (advisory, contacts care team — consistent with the L0–L4 clinical gate document: AI never issues medication decisions or diagnoses).
- Family tab: binding code, ABCDE shield radar, medication/strip restock card.

## Explicitly Cut

- Real backend, real VLM/OCR inference (demo uses simulated results), real Bluetooth device sync, real WhatsApp/SMS gateways, PDF export, real FHIR server, multi-tenant doctor web console (beyond a static demo view), push notifications, real voice recognition, pharmacy ordering.
