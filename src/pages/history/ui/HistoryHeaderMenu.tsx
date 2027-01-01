import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useCtx } from '@reatom/npm-react'
import { useCallback, useRef, useState } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import Animated from 'react-native-reanimated'
import { clearHistoryAction } from 'entities/listening-history'
import { ConfirmDialog } from 'shared/ui/confirm-dialog'
import { IconButton } from 'shared/ui/icon-button'
import { type AnchorRect, getDotsGlyphInset, useMenuTriggerFade } from 'shared/ui/menu'
import { useTheme } from 'shared/ui/theme'
import { HistoryHeaderMenuDropdown } from './HistoryHeaderMenuDropdown'

const ICON_SIZE = 24
const BUTTON_SIZE = 44

const CLEAR_TITLE = 'Очистить историю?'
const CLEAR_MESSAGE =
  'Вся история прослушивания будет удалена. Прогресс прослушивания проповедей сбросится.'
const CLEAR_CONFIRM_TEXT = 'Очистить'

export const HistoryHeaderMenu = () => {
  const { currentTheme } = useTheme()
  const ctx = useCtx()
  const [menuVisible, setMenuVisible] = useState(false)
  const [dialogVisible, setDialogVisible] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<AnchorRect | null>(null)
  const buttonRef = useRef<ViewInstance>(null)

  const handleOpenMenu = useCallback(() => {
    buttonRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
      setMenuAnchor({ height, width, x, y })
      setMenuVisible(true)
    })
  }, [])

  const handleClearOption = useCallback(() => {
    setMenuVisible(false)
    setDialogVisible(true)
  }, [])

  const handleClearConfirm = useCallback(() => {
    setDialogVisible(false)
    void clearHistoryAction(ctx)
  }, [ctx])

  const fadeStyle = useMenuTriggerFade(menuVisible)

  return (
    <>
      <Animated.View ref={buttonRef} style={fadeStyle} collapsable={false}>
        <IconButton
          style={styles.button}
          onPress={handleOpenMenu}
          accessibilityLabel='Меню истории'
          Icon={
            <MaterialCommunityIcons
              size={ICON_SIZE}
              name='dots-horizontal'
              color={currentTheme.text}
            />
          }
        />
      </Animated.View>

      <HistoryHeaderMenuDropdown
        anchor={menuAnchor}
        anchorRef={buttonRef}
        visible={menuVisible}
        onClear={handleClearOption}
        onClose={() => setMenuVisible(false)}
        anchorContentInset={getDotsGlyphInset(ICON_SIZE)}
      />

      <ConfirmDialog
        title={CLEAR_TITLE}
        message={CLEAR_MESSAGE}
        visible={dialogVisible}
        onConfirm={handleClearConfirm}
        confirmText={CLEAR_CONFIRM_TEXT}
        onCancel={() => setDialogVisible(false)}
      />
    </>
  )
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    height: BUTTON_SIZE,
    justifyContent: 'center',
    width: BUTTON_SIZE,
  },
})
