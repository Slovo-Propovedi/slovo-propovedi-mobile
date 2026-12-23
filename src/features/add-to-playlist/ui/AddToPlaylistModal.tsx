import { useCtx } from '@reatom/npm-react'
import { useEffect, useRef } from 'react'
import { Platform, StyleSheet, View, type ViewInstance } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { focusDomNode } from 'shared/lib/tab-cycle/webTabCycle.dom'
import { Modal } from 'shared/ui/modal'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { INDENTS } from 'shared/ui/theme'
import { type AddToPlaylistBindings } from '../lib/addToPlaylistControls'
import { type AddToPlaylistState } from '../lib/addToPlaylistState'
import { AddAllToPlaylistContent } from './AddAllToPlaylistContent'
import { AddSermonToPlaylistContent } from './AddSermonToPlaylistContent'

/**
 * Модалка мультивыбора плейлистов. Открытие/закрытие держит вызывающий экран
 * (`visible`/`onClose`), а `state` выбирает режим: одна проповедь
 * (`kind: 'sermon'`) или все проповеди исходного плейлиста (`kind: 'all'`).
 * Чекбоксы меняют только черновик; итоговый набор применяется по «Сохранить», а
 * «Отмена» и тап по фону черновик отбрасывают. Шапку модалки (заголовок и
 * кнопку создания плейлиста) рендерит тело — см. `AddToPlaylistBody`.
 *
 * Опциональные DI-пропсы (`AddToPlaylistBindings`) позволяют владельцу обернуть
 * строки/кнопку «Сохранить» в свои онбординг-цели и получить управление выбором —
 * сама фича об онбординге не знает (dependency inversion).
 * @param root0 - Пропсы модалки.
 * @param root0.bindControls - Отдаёт владельцу управление выбором.
 * @param root0.onClose - Закрыть модалку.
 * @param root0.renderCreateWrapper - Оборачивает кнопку «Создать плейлист».
 * @param root0.renderRowWrapper - Оборачивает строку плейлиста.
 * @param root0.renderSaveWrapper - Оборачивает кнопку «Сохранить».
 * @param root0.state - Режим и данные (проповедь или исходный плейлист).
 * @param root0.visible - Открыта ли модалка.
 */
export const AddToPlaylistModal = ({
  bindControls,
  onClose,
  renderCreateWrapper,
  renderRowWrapper,
  renderSaveWrapper,
  state,
  visible,
}: AddToPlaylistBindings & {
  onClose: () => void
  state: AddToPlaylistState
  visible: boolean
}) => {
  const ctx = useCtx()
  const createButtonRef = useRef<null | ViewInstance>(null)

  // Keyboard-opened modal lands on the plus button, not on the content or the
  // first control; pointer opens leave the focus where the tap landed.
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return
    if (ctx.get(isKeyboardFocusAtom) !== true) return
    focusDomNode(createButtonRef.current)
  }, [ctx, visible])

  return (
    <Modal visible={visible} onBackdropPress={onClose} initialFocusRef={createButtonRef}>
      <View style={styles.container}>
        {state.kind === 'sermon' ? (
          <AddSermonToPlaylistContent
            onClose={onClose}
            sermon={state.sermon}
            bindControls={bindControls}
            createButtonRef={createButtonRef}
            renderRowWrapper={renderRowWrapper}
            renderSaveWrapper={renderSaveWrapper}
            renderCreateWrapper={renderCreateWrapper}
          />
        ) : (
          <AddAllToPlaylistContent
            onClose={onClose}
            playlist={state.playlist}
            bindControls={bindControls}
            createButtonRef={createButtonRef}
            renderRowWrapper={renderRowWrapper}
            renderSaveWrapper={renderSaveWrapper}
            renderCreateWrapper={renderCreateWrapper}
          />
        )}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    minWidth: MODAL_MIN_WIDTH,
    paddingTop: INDENTS.medium,
  },
})
