// expo-image-manipulator is a cosmetic native dependency (bottom-strip crop).
// It is loaded lazily so a build without the native module still renders the
// playlist. Jest's CommonJS VM cannot intercept a native dynamic import()
// (same limitation as loadExpoUpdates), so the import lives behind this seam and
// tests substitute the resolved/rejected outcome.
export const loadImageManipulator = () => import('expo-image-manipulator')
