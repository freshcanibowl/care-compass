# Translation regression checks

Run `npm ci --ignore-scripts --no-audit --no-fund` then `npm test` (Node.js 22+ recommended).

The suite parses app.js with pinned Acorn 8.15.0, rejects duplicate literal keys in I18N declarations/assignments before JavaScript can overwrite them, checks 9 migrated keys directly in zh/en/ms, and executes the actual t/timeSlot/aiCardText functions extracted through the AST for all 12 language/slot combinations. Mutation controls verify duplicate-key detection and the English-to-Malay overwrite scenario.

Recovery environment result: 16 passed, 0 failed, 0 skipped on 2026-12-05 MYT. Input app.js Git blob f0195010532cc696b768b3392feb22a8a001cb0f. App boot and DOM rendering are intentionally not executed; this is not a browser or APK test, full-surface localization audit, medical translation review, clinical validation or hackathon compliance check. Unknown dictionary structures fail for explicit review. No application behavior or APK was changed.
