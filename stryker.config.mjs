/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  packageManager: 'npm',
  testRunner: 'vitest',
  mutate: ['src/domain/**/*.ts'],
  reporters: ['clear-text', 'progress-append-only'],
  coverageAnalysis: 'perTest',
  vitest: {
    configFile: 'vite.config.ts',
    related: false,
  },
  thresholds: {
    high: 80,
    low: 60,
    break: null,
  },
};
