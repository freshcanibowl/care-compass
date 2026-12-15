# Care Compass · 智能护航 (ケア・コンパス) — POC

> **Care Compass** — three-tap chronic care for elderly "four highs + one kidney" patients.


An ultra-low-friction chronic-care app prototype for elderly "four highs + one kidney" patients
(T2DM · hypertension · hyperlipidemia · CKD) and their family caregivers, optimized for the
Malaysian/SEA context. Built on three principles:

1. **3 步触达** — every core action ≤3 steps from login (4 main tabs + 1 central floating camera).
2. **零键盘输入优先** — zero-keyboard entry: one-tap meds, +150ml/+250ml water, chip tags, camera OCR, voice.
3. **AI 主动喂饭** — AI is invisible & proactive, embedded in 5 touchpoints — never a chat box.

## How to run

No build step, no dependencies. Double-click **`index.html`** (any modern browser, desktop or mobile).
Tailwind loads from CDN — first load needs internet; after that the demo logic runs fully offline.

Try: login → 一键全服 → water +250ml → central 📸 (4 modes: meal / lab / device / med box)
→ 🎤 long-press the 📸 for voice entry → 🚨 SOS (15-15 hypoglycemia state machine & sick-day guardrail)
→ 指标化验 tab (trends, history with attribution, doctor 3-minute report, risk dashboard, archive wall).
🌐 toggle cycles 华 → EN → BM.

## Feature map (objective coverage)

| Area | Features |
|---|---|
| 今日护航 | 80/20 energy ring, time-aware AI action card, 💊一键全服, 💧water tumbler (CKD only), ⚖️weight & edema self-check (3-day >2kg alert), family feed, 💬causal-attribution card |
| 相机 (central) | 📸 meal AI (traffic-light + kidney note + eating-order checklist + 15m walk timer), 📄 lab-report OCR (lipid 4 + renal 3, auto CKD-mode switch), 📟 device screen OCR (BP/glucose backfill confirm), 💊 med-box OCR (auto dosing schedule), 🎤 long-press voice entry |
| 快速录入 | Glucose: 1 value + auto time-slot + chips. BP: 3 fields + chips. Water: taps only. Traffic-light re-coloring (color + shape + label) |
| 指标化验 | 4-metric switcher, history rows with attribution columns, 👨‍⚕️ 3-minute clinic report (QR + adherence + 3 questions), doctor/family risk dashboard (SLA columns), timeline lab-archive wall |
| SOS | Full-screen overlay: hypoglycemia 15-15 state machine (timer → retest → round 2 → escalation) + sick-day medication guardrail (advisory wording) |
| 我的家人 | Invite code, ABCDE shields, medbox restock card |
| i18n & a11y | 华/EN/BM cycle; traffic lights always color + shape + text; body ≥16px, hero metrics 36px; touch targets ≥48px |

## Safety boundary (important)

All AI results are **pre-scripted demo data**. The prototype follows the project's clinical
messaging gates (`devpost/` planning docs): AI only **reminds, records, and drafts** — it never
diagnoses, never orders medication changes. The sick-day screen advises contacting the care team
rather than issuing stop-medication instructions. Not for clinical use.

## Repository layout

```
index.html              # app shell + Tailwind + overlays container
app.js                  # state, i18n (zh/en/ms), renderers, camera/voice/SOS logic
devpost/scope.md        # unique kernel, POC boundary, explicit cuts
devpost/prd.md          # core journey (9 steps) + acceptance criteria
devpost/spec.md         # components, data model, failure modes
devpost/checklist.md    # build slices + 3 revision rounds (audited)
devpost/app-map.html    # visual take-home map
```

## Next stage (deliberately out of scope)

Real VLM/OCR inference, backend/FHIR sync, Bluetooth devices, PDF export, push/SMS gateways,
pharmacy integration — tracked in `devpost/scope.md > Explicitly Cut` as the next phase.
