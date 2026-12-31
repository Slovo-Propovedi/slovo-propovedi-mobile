import { useAtom } from '@reatom/npm-react'
import { type ComponentProps } from 'react'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { ListFocusHintChip } from 'shared/ui'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'

/**
 * More-menu hint chip: the shared TV/list chip with the page's top chrome
 * clearance. Hidden while the expanded fullscreen player covers the page.
 * @param props - The list focus model.
 * @param props.model - Focus model of the More menu.
 */
export const MoreMenuHintChip = ({
  model,
}: {
  model: ComponentProps<typeof ListFocusHintChip>['model']
}) => {
  const { topChromeHeight } = useScreenChromePadding()
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  if (isPlayerExpanded) return null

  return <ListFocusHintChip model={model} topInset={topChromeHeight + INDENTS.low} />
}
