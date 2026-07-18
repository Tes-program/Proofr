import { baseConfig } from '@proofr/config/eslint.base.mjs';

export default [
  ...baseConfig,
  {
    rules: {
      // TypeScript already catches genuinely undefined variables; no-undef
      // otherwise false-positives on RN's `__DEV__` global and Jest's
      // ambient `describe`/`it`/`expect`/`jest` globals (from @types/jest).
      'no-undef': 'off',
    },
  },
];
