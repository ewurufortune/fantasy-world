# Preparation and recruitment retries

Verified against original AFMP patch v1.0.0.5: Recruit Character permits zero total preparation days; Fraternize permits ten total days. `strategy/preparation.js` owns the per-tactic configuration. Other tactics retain the existing allowance pending verification; those allowances are not claimed as original-game values. Fraternize retains this app's existing base preparation duration within its ten-day total cap and its existing bonus per extra day.

The mobile planner hides extra preparation for recruitment, limits Fraternize's stepper to the remaining allowance, and resets extra preparation when switching tactics. Engine validation rejects excessive, fractional, or negative preparation. Forecasts also bound preparation, so invalid requests cannot display unearned bonuses.

Recruitment repeats against the same person are checked across all coordinators. A completed attempt less than seven days earlier incurs ten percentage points per remaining day: the percentage-scale equivalent of the original two difficulty points on a d20. Success and failure both count; cancellations do not. This history spans year boundaries. The app's existing 18–96% probability limits remain.

Forecasts evaluate the retry interval at the projected completion date, including earlier queued attempts. Resolution checks actual completed attempts again, so simultaneous assignments cannot bypass the penalty and canceled pending attempts do not impose it. Other forecast factors remain fixed at dispatch. Existing in-flight assignments without the new score snapshot retain their recorded estimate.

The original executable's prep clamp is at 0x5e7b90, reading offset 0x360. Recruit sets zero at 0x631e2c; Fraternize sets ten at 0x62a826. The recruitment repeat helper is called at 0x632144–0x63216f. Isolated x86 verification and disassembly notes are retained outside the app under /Users/mac/Downloads/AFMP-inspection.
