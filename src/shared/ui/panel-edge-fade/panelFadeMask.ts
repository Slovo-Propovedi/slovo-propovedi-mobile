// Test hooks of the panel-edge fade: the native mask gradient and its end
// spacer, so tests can assert the band geometry and the ramp direction.
export const PANEL_FADE_GRADIENT_TEST_ID = 'panel-edge-fade-gradient'
export const PANEL_FADE_END_SPACER_TEST_ID = 'panel-edge-fade-end-spacer'

/**
 * Web CSS alpha mask for the panel-edge fade: opaque above the fade band,
 * fading to transparent at the end inset and staying transparent below it.
 * @param endInset - Inset from the container bottom where the fade ends.
 * @param fadeHeight - Height of the fade band above the end inset.
 */
export const getPanelFadeMaskImage = (endInset: number, fadeHeight: number): string => {
  const fadeTop = endInset + fadeHeight

  return `linear-gradient(to bottom, #000 0, #000 calc(100% - ${fadeTop}px), transparent calc(100% - ${endInset}px), transparent 100%)`
}
