import { useEffect, useRef } from 'react'

/**
 * Fires the geometry heal tick when the active theme flips: the glass surface
 * remounts on `key={isLight}`, so Fabric can re-apply stale animated props from
 * the shadow tree until the transform worklet re-runs. The first render does
 * not tick (the cold-start tick belongs to the scope attach layout).
 * @param isLight - Active theme flag.
 * @param forceGeometryReapply - Heal tick callback from `useExpandAnimation`.
 */
export const useGeometryReapplyOnThemeFlip = (
  isLight: boolean,
  forceGeometryReapply: () => void,
) => {
  const previousIsLightRef = useRef(isLight)

  useEffect(() => {
    if (previousIsLightRef.current === isLight) return
    previousIsLightRef.current = isLight
    forceGeometryReapply()
  }, [forceGeometryReapply, isLight])
}
