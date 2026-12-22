import { type SliderDpadChain } from './sliderDpadChain.types'
import { getSliderFocusTarget } from './sliderFocusTarget'

export interface SliderDpadGrid {
  columnCount: number
  itemCount: number
  rows: number
}

const isFirstSlider = (chain: SliderDpadChain, sliderIndex: number): boolean => {
  const selfHeader = chain.getHeaderTag(sliderIndex)

  return selfHeader !== undefined && selfHeader === chain.getFirstHeaderTag()
}

const isLastSlider = (chain: SliderDpadChain, sliderIndex: number): boolean => {
  const selfHeader = chain.getHeaderTag(sliderIndex)

  return selfHeader !== undefined && selfHeader === chain.getLastHeaderTag()
}

export const getSliderCardDpadRoutes = ({
  chain,
  globalIndex,
  grid,
  sliderIndex,
}: {
  chain: SliderDpadChain
  globalIndex: number
  grid: SliderDpadGrid
  sliderIndex: number
}): {
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusRight?: number
  nextFocusUp?: number
} => {
  const selfTag = chain.getCardTag(sliderIndex, globalIndex)
  const upTarget = getSliderFocusTarget({ ...grid, currentIndex: globalIndex, direction: 'up' })
  const downTarget = getSliderFocusTarget({ ...grid, currentIndex: globalIndex, direction: 'down' })
  const leftTarget = getSliderFocusTarget({ ...grid, currentIndex: globalIndex, direction: 'left' })
  const rightTarget = getSliderFocusTarget({
    ...grid,
    currentIndex: globalIndex,
    direction: 'right',
  })
  const nextFocusUp =
    upTarget !== null
      ? (chain.getCardTag(sliderIndex, upTarget) ?? selfTag)
      : globalIndex === 0
        ? (chain.getHeaderTag(sliderIndex) ?? selfTag)
        : selfTag
  let nextFocusDown: number | undefined
  if (downTarget !== null) nextFocusDown = chain.getCardTag(sliderIndex, downTarget) ?? selfTag
  else if (globalIndex === grid.itemCount - 1) {
    // Outer boundary of the whole sliders block: the last slider's last card
    // wraps to the first slider's header; a missing opposite end keeps the
    // self-clamp.
    const nextHeader = chain.getNextHeaderTag(sliderIndex)
    if (nextHeader !== undefined) nextFocusDown = nextHeader
    else if (isLastSlider(chain, sliderIndex)) nextFocusDown = chain.getFirstHeaderTag() ?? selfTag
    else nextFocusDown = selfTag
  } else nextFocusDown = selfTag
  // Horizontal arrows wrap within this slider's own card grid (first ↔ last
  // card, no cross-slider movement); an unmounted opposite end falls back to
  // the self-clamp and re-resolves once its tag registers.
  const nextFocusLeft =
    leftTarget !== null ? (chain.getCardTag(sliderIndex, leftTarget) ?? selfTag) : selfTag
  const nextFocusRight =
    rightTarget !== null ? (chain.getCardTag(sliderIndex, rightTarget) ?? selfTag) : selfTag

  return { nextFocusDown, nextFocusLeft, nextFocusRight, nextFocusUp }
}

export const getSliderHeaderDpadRoutes = ({
  chain,
  sliderIndex,
}: {
  chain: SliderDpadChain
  sliderIndex: number
}): {
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusRight?: number
  nextFocusUp?: number
} => {
  const selfTag = chain.getHeaderTag(sliderIndex)
  const previousLastCard = chain.getPrevLastCardTag(sliderIndex)
  let nextFocusUp = previousLastCard
  if (nextFocusUp === undefined && isFirstSlider(chain, sliderIndex))
    nextFocusUp = chain.getLastSliderLastCardTag() ?? chain.getLastHeaderTag() ?? selfTag

  return {
    nextFocusDown: chain.getFirstCardTag(sliderIndex) ?? selfTag,
    nextFocusLeft: selfTag,
    nextFocusRight: selfTag,
    nextFocusUp: nextFocusUp ?? selfTag,
  }
}
