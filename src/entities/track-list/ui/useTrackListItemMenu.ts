import { type MouseEvent, type Ref, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type ViewInstance } from 'react-native'
import { useHasFinePointer } from 'shared/lib/hooks/useHasFinePointer'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { useTVMenuKey } from 'shared/lib/tv'
import { type AnchorRect } from 'shared/ui/menu'
import { type PressableButtonProps } from 'shared/ui/pressable-button'
import { type TrackListMenuControls } from './types'

interface TrackListItemMenu {
  handleItemPress: () => void
  handleToggleCache: () => Promise<void>
  handleToggleMenu: () => void
  isMenuOpen: boolean
  menuAnchor: AnchorRect | null
  menuTriggerProps: Pick<PressableButtonProps, 'onContextMenu' | 'onLongPress'>
  /** Trigger ref the row hands to the content: measures the anchor and feeds the list-focus gate. */
  menuTriggerRef: Ref<ViewInstance>
}

const assignFocusRef = (ref: Ref<ViewInstance> | undefined, node: null | ViewInstance) => {
  if (typeof ref === 'function') ref(node)
  else if (ref !== null && ref !== undefined) ref.current = node
}

// The row dropdown's lifecycle: open/close, the trigger's viewport-fixed anchor, and
// the handlers the row binds to its press/long-press and the cache toggle. Kept in its
// own hook so the row's rendering stays under the line limit.
export const useTrackListItemMenu = ({
  audioUrl,
  bindMenuOpener,
  listFocus,
  onPress,
  toggleCache,
}: {
  audioUrl?: string
  bindMenuOpener?: (controls: TrackListMenuControls) => void
  /**
   * Opt-in keyboard/D-pad focus gate: its menuRef is the ⋯ trigger ref the list
   * rove follows, and its highlight marks the row that owns the remote MENU key.
   */
  listFocus?: ListFocusGate
  onPress: () => void
  toggleCache: () => Promise<void>
}): TrackListItemMenu => {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<AnchorRect | null>(null)
  const dotsButtonRef = useRef<ViewInstance>(null)
  const hasFinePointer = useHasFinePointer()

  // One trigger node serves two owners: the menu measures it, the focus gate
  // focuses it. Merging here keeps the row component free of ref plumbing.
  const menuTriggerRef = useMemo<Ref<ViewInstance>>(
    () => (node: null | ViewInstance) => {
      dotsButtonRef.current = node
      assignFocusRef(listFocus?.menuRef, node)
    },
    [listFocus?.menuRef],
  )

  // The menu renders in a viewport-fixed Modal portal, so the anchor must be
  // measured in viewport coords. measure() returns page coords on web (offset
  // by scroll) and would fly the menu away on a scrolled page.
  const measureButton = useCallback(() => {
    dotsButtonRef.current?.measureInWindow((x, y, width, height) =>
      setMenuAnchor({ height, width, x, y }),
    )
  }, [])

  const openMenu = useCallback(() => {
    if (!audioUrl) return
    measureButton()
    setIsMenuOpen(true)
  }, [audioUrl, measureButton])

  const closeMenu = useCallback(() => setIsMenuOpen(false), [])

  // Hand the dropdown controls to the owner (the tour drives the live menu).
  useEffect(() => {
    bindMenuOpener?.({ close: closeMenu, open: openMenu })
  }, [bindMenuOpener, closeMenu, openMenu])

  const handleToggleMenu = () => {
    if (isMenuOpen) closeMenu()
    else openMenu()
  }

  // The remote MENU key opens the same dropdown as touch long-press, but only
  // while this row is the focused D-pad element of an entered list.
  useTVMenuKey(listFocus?.highlighted === true, handleToggleMenu)

  // Desktop web: right-click opens the menu; suppress the native browser menu.
  const handleContextMenu = (event: MouseEvent) => {
    // Rows without a sermon keep the native browser menu — nothing to open instead.
    if (!audioUrl) return
    event.preventDefault()
    handleToggleMenu()
  }

  // A mouse replaces the long-press gesture with right-click; touch keeps long-press.
  const menuTriggerProps: TrackListItemMenu['menuTriggerProps'] = hasFinePointer
    ? { onContextMenu: handleContextMenu }
    : { onLongPress: handleToggleMenu }

  const handleToggleCache = async () => {
    setIsMenuOpen(false)
    await toggleCache()
  }

  const handleItemPress = () => {
    if (isMenuOpen) closeMenu()
    onPress()
  }

  return {
    handleItemPress,
    handleToggleCache,
    handleToggleMenu,
    isMenuOpen,
    menuAnchor,
    menuTriggerProps,
    menuTriggerRef,
  }
}
