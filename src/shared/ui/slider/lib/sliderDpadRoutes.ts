import { type SliderDpadChain } from './sliderDpadChain.types'
import { getSliderFocusTarget } from './sliderFocusTarget'

export interface SliderDpadGrid {
  columnCount: number
  itemCount: number
  rows: number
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
}): { nextFocusDown?: number; nextFocusUp?: number } => {
  const selfTag = chain.getCardTag(sliderIndex, globalIndex)
  const upTarget = getSliderFocusTarget({ ...grid, currentIndex: globalIndex, direction: 'up' })
  const downTarget = getSliderFocusTarget({ ...grid, currentIndex: globalIndex, direction: 'down' })
  const nextFocusUp =
    upTarget !== null
      ? (chain.getCardTag(sliderIndex, upTarget) ?? selfTag)
      : globalIndex === 0
        ? (chain.getHeaderTag(sliderIndex) ?? selfTag)
        : selfTag
  const nextFocusDown =
    downTarget !== null
      ? (chain.getCardTag(sliderIndex, downTarget) ?? selfTag)
      : globalIndex === grid.itemCount - 1
        ? (chain.getNextHeaderTag(sliderIndex) ?? selfTag)
        : selfTag

  return { nextFocusDown, nextFocusUp }
}

export const getSliderHeaderDpadRoutes = ({
  chain,
  sliderIndex,
}: {
  chain: SliderDpadChain
  sliderIndex: number
}): { nextFocusDown?: number; nextFocusUp?: number } => {
  const selfTag = chain.getHeaderTag(sliderIndex)

  return {
    nextFocusDown: chain.getFirstCardTag(sliderIndex) ?? selfTag,
    nextFocusUp: chain.getPrevLastCardTag(sliderIndex) ?? selfTag,
  }
}
