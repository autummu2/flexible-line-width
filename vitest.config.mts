import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Worker threads keep the suite runnable in restricted environments that
    // forbid spawning child processes.
    pool: 'threads',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/main.ts',
        'src/panel.ts',
        'src/settings-tab.ts',
        'src/width-control.ts',
        'src/i18n.ts',
        'src/css.ts',
        'src/types.ts',
      ],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
});
