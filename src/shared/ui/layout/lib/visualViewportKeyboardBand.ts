// WebKit on iOS may exclude the home-indicator band from
// visualViewport.height, so `innerHeight - (height + offsetTop)` reads as a
// permanent phantom band that would lift the chrome twice (the 21 dp
// `IOS_WEB_ISLANDS_GAP` plus this band). A real re-expanded Safari toolbar band
// is ~80-100 px and the keyboard is at least 200 px, so anything below 40 px is
// noise or that phantom and must not lift. Dead-zone caveat: a band crossing
// 40 px mid-animation jumps 0 -> >=40 in one frame; accepted because real
// toolbar bands are ~80-100 px, so the jump lands above the chrome anyway.
const MIN_LIFT_BAND = 40

/**
 * Bottom occlusion band of the web visual viewport (dp): the keyboard on iOS
 * Safari/PWA and the re-expanded Safari toolbar strip. Zero without a viewport
 * or below the phantom-band threshold.
 */
export const getVisualViewportBottomBand = (): number => {
  const viewport = window.visualViewport
  if (!viewport) return 0

  const band = Math.max(0, window.innerHeight - (viewport.height + viewport.offsetTop))

  return band < MIN_LIFT_BAND ? 0 : band
}
