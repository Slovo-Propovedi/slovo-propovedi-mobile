import { type ComponentRef, useEffect, useRef, useState } from 'react'
import { type View } from 'react-native'

// Start loading a little before the cover scrolls in (page and slider scroll).
const MARGIN = '300px'

/**
 * Web: reports when the cover's container comes near the viewport (or the
 * visible part of its horizontal slider) and stays `true` afterwards. Geometry
 * based, so it also works while the startup splash keeps `#root` hidden —
 * unlike the browser's `loading='lazy'`.
 * @param enabled - `false` reports `isNear` immediately (eager covers).
 */
export const useNearViewport = (enabled: boolean) => {
  const ref = useRef<ComponentRef<typeof View>>(null)
  // The browser without IntersectionObserver is an eager fallback: report near
  // from the first render instead of setting it from an effect.
  const canObserve = typeof IntersectionObserver !== 'undefined'
  const [isNear, setIsNear] = useState(!enabled || !canObserve)

  useEffect(() => {
    if (!enabled || !canObserve || isNear) return

    const node: unknown = ref.current
    if (!(node instanceof Element)) {
      // Practically unreachable with react-native-web, but a ref target that is
      // not a DOM Element keeps the eager load, mirroring the no-IO branch.
      // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- eager fallback for an unobservable node
      setIsNear(true)
      return
    }

    const observer = new IntersectionObserver(
      entries => {
        if (!entries.some(entry => entry.isIntersecting)) return
        setIsNear(true)
        observer.disconnect()
      },
      // scrollMargin extends the clipping of scroll containers (sliders);
      // browsers without it ignore the unknown option.
      { rootMargin: MARGIN, scrollMargin: MARGIN },
    )
    observer.observe(node)

    return () => observer.disconnect()
  }, [canObserve, enabled, isNear])

  return { isNear, ref }
}
