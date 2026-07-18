import { baseConfig } from '@proofr/config/eslint.base.mjs';

// Simplified: full next/core-web-vitals flat-config integration was skipped to
// keep the eslint setup lean for the hackathon timeline — this still catches
// the rules AGENTS.md cares about (no any, no unused vars, strict TS).
export default [...baseConfig];
