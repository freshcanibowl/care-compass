# Spec — Care Compass POC (single-file HTML prototype)

status: approved
source: derived from the user's goal specification + prior Wireframe Spec v1.0 and UI Design System v1.0 (traffic-light palette, type scale).

## Components

Single file `index.html` (Tailwind via CDN + inline `<script>`; no build step):

- `#view-login` — role-aware login screen (patient default; demo PIN-free "login" button).
- `#view-app` — phone-frame shell: header (greeting, clinic tag, 华/EN toggle, SOS capsule), scrollable content, bottom nav (4 tabs + central floating 📸 button).
- Tab panels: `#tab-home`, `#tab-eat`, `#tab-labs`, `#tab-family`.
- Overlays/sheets: `#sheet-camera` (simulated AI analysis), `#sheet-glucose`, `#sheet-bp`, `#overlay-sos` (branch A 15-15, branch B sick-day), `#sheet-report` (3-minute doctor report).

## File Structure

```
index.html          # everything: markup, Tailwind classes, JS state machine
devpost/            # planning docs (scope, prd, spec, checklist)
```

## Data Model (in-memory JS)

```js
state = {
  lang: 'zh'|'en',
  ckd: true,                      // CKD tag on → water/三控 cards visible
  medsTaken: bool, waterMl: int (0..1500),
  glucose: {value, slot}, bp: {sys, dia, hr},
  walkDeadline: timestamp|null,   // 15m timer
  sos: {mode: 'pick'|'hypo'|'sick', round: int, timer}
}
```

## Traffic-light tokens (from UI Design System)

- Green `#047857` on `#ECFDF5`, symbol ●, label 达标 / OK
- Amber `#B45309` on `#FFFBEB`, symbol ▲, label 注意 / Caution
- Red `#B91C1C` on `#FEF2F2`, symbol ◆, label 超标 / Crisis
- Purple kidney `#6D28D9`, primary teal `#0F766E`; canvas `#F4F6F9`; body ≥16px, hero metrics ≥36px; touch targets ≥48px.

## External Services

None. Tailwind CDN only. All AI results, report, OCR are pre-scripted demo data.

## Failure Modes

- Camera/AI: "拍摄" button shows a loading shimmer then the canned Nasi Campur analysis (no real camera).
- Empty quick-entry values → disabled save button.
- Walk/SOS timers use `setInterval`; closing overlay clears intervals.
- Language toggle swaps strings via a dictionary; missing key falls back to Chinese.

## Where It Runs and How Someone Tries It

Open `index.html` in any browser (double-click; mobile or desktop). Login → demo flows per PRD Core Journey.
