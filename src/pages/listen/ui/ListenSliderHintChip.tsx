import { useAtom } from '@reatom/npm-react'
import { type ComponentProps } from 'react'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { ListFocusHintChip } from 'shared/ui'

/**
 * Slider-region hint chip of the Listen page: hidden while the expanded
 * fullscreen player covers the page, so the covered sliders never paint their
 * chip over the player surface.
 * @param props - The shared list focus chip props for the slider region.
 */
export const ListenSliderHintChip = (props: ComponentProps<typeof ListFocusHintChip>) => {
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  if (isPlayerExpanded) return null

  return <ListFocusHintChip {...props} />
}
