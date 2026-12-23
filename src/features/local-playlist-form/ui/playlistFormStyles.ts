import { StyleSheet } from 'react-native'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'

// Общие стили форм создания/редактирования локального плейлиста: шапка,
// поле названия и нижние действия. Формы рендерятся внутри `Modal`.

export const playlistFormStyles = StyleSheet.create({
  actionButton: {
    alignItems: 'center',
    flex: 1,
    padding: INDENTS.medium,
  },
  actionLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  actions: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
  },
  container: {
    minWidth: MODAL_MIN_WIDTH,
    paddingTop: INDENTS.medium,
  },
  delete: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
    justifyContent: 'center',
    padding: INDENTS.medium,
  },
  deleteText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  field: {
    paddingHorizontal: INDENTS.high,
  },
  submit: {
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: INDENTS.medium,
  },
  submitDisabled: {
    opacity: 0.5,
  },
  submitText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
})
