// TypeScript fallback - actual platform resolution handled by Metro/Webpack.
// MUST stay `.tsx`: Metro iterates `sourceExts` in order and `ts` comes before
// `tsx`, so an `index.ts` fallback would win on web before `index.web.tsx` is
// considered (the native MaskedView fallback does not mask on web). Covered by
// index.web.test.
export { PanelEdgeFade } from './index.native'
