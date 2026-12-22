import { useAtom } from '@reatom/npm-react'
import { type ComponentProps } from 'react'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { BACK_LIST_HINTS, ListFocusHintChip } from 'shared/ui'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'

/**
 * Offline list hint chip: the shared TV/list chip with the page's top chrome
 * clearance and the web keyboard hints for the list region. Hidden while the
 * expanded fullscreen player covers the page.
 * @param props - The list focus model.
 * @param props.model - Focus model of the offline list.
 */
export const OfflineListHintChip = ({
  model,
}: {
  model: ComponentProps<typeof ListFocusHintChip>['model']
}) => {
  const { topChromeHeight } = useScreenChromePadding()
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  if (isPlayerExpanded) return null

  return (
    <ListFocusHintChip
      model={model}
      webHints={BACK_LIST_HINTS}
      topInset={topChromeHeight + INDENTS.low}
    />
  )
}
