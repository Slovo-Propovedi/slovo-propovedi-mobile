import { useAction } from '@reatom/npm-react'
import { useEffect } from 'react'
import { useWindowDimensions } from 'react-native'
import { type SharedValue, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { nextBarCollapsedState, setBarCollapsed } from 'shared/ui/layout'

// The cover keeps the proportions of an average phone on larger screens and
// shrinks with the viewport on smaller ones.
const REFERENCE_SCREEN_HEIGHT = 800
// Cover height is half of the (capped) viewport height.
const BASE_IMAGE_HEIGHT_RATIO = 0.5

interface UseCollapsingHeaderResult {
  headerImageHeight: number
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  scrollY: SharedValue<number>
}

export const useCollapsingHeader = (): UseCollapsingHeaderResult => {
  const scrollY = useSharedValue(0)
  const { height: windowHeight } = useWindowDimensions()
  // The same scroll handler also drives the floating bottom bar, so the list
  // keeps a single worklet instead of stacking a second scroll handler.
  const applyBarCollapsed = useAction(setBarCollapsed)
  const isSuspended = useIsBarCollapseSuspended()
  const isSuspendedSv = useSharedValue(isSuspended)
  const wasBarCollapsedSv = useSharedValue(false)

  const headerImageHeight =
    Math.min(windowHeight, REFERENCE_SCREEN_HEIGHT) * BASE_IMAGE_HEIGHT_RATIO

  useEffect(() => {
    isSuspendedSv.value = isSuspended
  }, [isSuspended, isSuspendedSv])

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      scrollY.value = event.contentOffset.y

      if (isSuspendedSv.value) return

      const nextCollapsed = nextBarCollapsedState(event.contentOffset.y, wasBarCollapsedSv.value)
      if (nextCollapsed === null) return

      wasBarCollapsedSv.value = nextCollapsed
      scheduleOnRN(applyBarCollapsed, nextCollapsed)
    },
  })

  return {
    headerImageHeight,
    scrollHandler,
    scrollY,
  }
}
