import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Testing Library's own auto-cleanup only registers itself against a global
// `afterEach`, which doesn't exist here since `test.globals` is off — so it
// has to be wired up explicitly, or every test after the first in a file
// renders on top of the previous one's leftover DOM.
afterEach(() => {
  cleanup();
});
