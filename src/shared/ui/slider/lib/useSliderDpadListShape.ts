import { useEffect, useMemo } from 'react'
import { type SliderDpadChain } from './sliderDpadChain.types'
import { type SliderDpadGrid } from './sliderDpadRoutes'

/**
 * Registers one slider row's shape in the ordered D-pad chain and returns the
 * grid used to resolve its card routes.
 * @param params - Chain and current row geometry.
 * @param params.chain - Ordered slider chain, when the listen gate is present.
 * @param params.columnCount - Number of horizontal columns.
 * @param params.itemCount - Number of slides in the row.
 * @param params.rows - Slides per column.
 * @param params.sliderIndex - Explicit render-order index of the slider.
 * @returns Grid snapshot for card route resolution.
 */
export const useSliderDpadListShape = ({
  chain,
  columnCount,
  itemCount,
  rows,
  sliderIndex,
}: {
  chain?: SliderDpadChain
  columnCount: number
  itemCount: number
  rows: number
  sliderIndex?: number
}): SliderDpadGrid => {
  useEffect(() => {
    if (chain === undefined || sliderIndex === undefined) return

    return chain.registerShape(sliderIndex, itemCount, rows)
  }, [chain, itemCount, rows, sliderIndex])

  return useMemo(() => ({ columnCount, itemCount, rows }), [columnCount, itemCount, rows])
}
