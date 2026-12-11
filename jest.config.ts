import { type Config } from 'jest'

const config: Config = {
  collectCoverage: true,
  collectCoverageFrom: [
    '**/*.{js,jsx}',
    '!**/coverage/**',
    '!**/node_modules/**',
    '!dist/**',
    '!**/babel.config.js',
    '!**/jest.setup.js',
    '!eslint.config.js',
    '!jest.config.ts',
    '!__mocks__/**',
  ],
  preset: 'jest-expo',
  moduleNameMapper: {
    // @react-native/jest-preset 0.89 mocks react-native/Libraries/AppState/useAppState,
    // an entry point that only exists in React Native 0.89+. Expo SDK 58 ships RN
    // 0.88.2, so resolve the mock target to the preset's own mock to keep the shared
    // setup script loadable. Reporter: react-native preset setup.js requires this path.
    '^react-native/Libraries/AppState/useAppState$':
      '<rootDir>/node_modules/@react-native/jest-preset/jest/mocks/useAppState',
  },
  // Cap workers to a quarter of the machine's cores so test runs stay
  // responsive on low-resource machines (slower is fine, freezing is not).
  maxWorkers: '25%',
  // Recycle a worker once its resident memory crosses this threshold
  // (checked between test files). Primary OOM cap is --maxWorkers=2 in CI;
  // this prevents RSS accumulation across heavy jest-expo/RN suites.
  workerIdleMemoryLimit: '1GB',
  // CI runner (2 workers on a shared arm64 host) can exceed the 5s jest
  // default on heavy jest-expo suites. The earlier AdminSermonsScreen failures
  // were act races, not slowness; the 15s headroom stays because it keeps real
  // hangs failing fast while leaving the full CI run unbothered by timeouts.
  testTimeout: 15000,
  // Runs inside the test framework (needs `afterEach`). Same-level afterEach
  // hooks run in declaration order, so session-cache is first: its wipe runs
  // BEFORE the console guard's afterEach report, which means noise from a
  // genuinely failing wipe is recorded and fails the test loudly. The guard's
  // beforeEach still arms before any file-level hook either way.
  setupFilesAfterEnv: ['./__mocks__/session-cache.js', './__mocks__/console-guard.js'],
  setupFiles: [
    // Must stay first: src/shared/config/env.ts validates EXPO_PUBLIC_* at module
    // load, and jest does not load .env.
    './__mocks__/env.js',
    './__mocks__/@react-native-async-storage/async-storage.js',
    './__mocks__/apk-installer.js',
    './__mocks__/audio-effects.js',
    './__mocks__/expo-asset.js',
    './__mocks__/expo-blur.js',
    './__mocks__/expo-constants.js',
    './__mocks__/expo-haptics.js',
    './__mocks__/expo-image.js',
    './__mocks__/expo-image-manipulator.js',
    './__mocks__/expo-navigation-bar.js',
    './__mocks__/expo-secure-store.js',
    './__mocks__/inset-sync.js',
    './__mocks__/react-native-gesture-handler.js',
    './__mocks__/react-native-reanimated.js',
    './__mocks__/react-native-worklets.js',
  ],
  transform: {
    '^.+\\.mjs$': 'babel-jest',
  },
  transformIgnorePatterns: [
    // uuid resolves to its ESM build under jest-expo's custom export conditions
    // (['require', 'react-native']), so babel must transform it for jest's CJS runtime.
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|ky|standard-navigation|debounce|@faker-js|uuid)',
  ],
}

export default config
