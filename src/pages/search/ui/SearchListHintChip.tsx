import { useAtom } from '@reatom/npm-react'
import { type ComponentProps } from 'react'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { ListFocusHintChip } from 'shared/ui'

/**
 * Hint chip of the search list region: hidden while the expanded fullscreen
 * player covers the page. Kept as a leaf so the expand flip never re-renders
 * the search results list on the expand commit.
 * @param props - The shared list focus chip props for the search list region.
 */
export const SearchListHintChip = (props: ComponentProps<typeof ListFocusHintChip>) => {
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  if (isPlayerExpanded) return null

  return <ListFocusHintChip {...props} />
}
