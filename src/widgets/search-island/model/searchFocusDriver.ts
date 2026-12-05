import { isSearchChromeRetractAtom } from 'features/sermon-search/@x/barMorph'
import { createAtomMorphDriver } from 'shared/lib/hooks/atomMorphDriver'
import { BAR_MORPH_DURATION_MS } from 'shared/ui/layout'

/**
 * Focus progress shared by the search frame, the tucking mini pill and the
 * tab island fade. The surfaces read this one value, so the retraction cannot
 * desync. Driven by the native-only retract atom: on web the focus flag gates
 * the keyboard lift instead and the chrome must not hide.
 */
export const searchFocusMorphDriver = createAtomMorphDriver({
  atom: isSearchChromeRetractAtom,
  durationMs: BAR_MORPH_DURATION_MS,
})
