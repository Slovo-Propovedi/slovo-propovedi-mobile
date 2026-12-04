import { type ReactNode, useCallback, useEffect, useRef } from 'react'
import {
  type FocusEvent,
  KeyboardAvoidingView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { withBottomInset } from '../../lib/utils/withBottomInset'
import { INSET_SYNC_LATERAL_EDGES } from '../inset-sync/edges'
import { InsetSyncView } from '../inset-sync/InsetSyncView'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FormFieldScrollProvider } from './formFieldScrollContext'
import { FormSubmitContext } from './formSubmitContext'

// Высота заголовка нативного стека без safe-area: iOS — 44pt (large title
// выключен в этой навигации), Android — 56dp. Нужна для keyboardVerticalOffset
// на iOS, чтобы поле не уезжало под шапку при поднятой клавиатуре.
const NAV_HEADER_HEIGHT = Platform.OS === 'ios' ? 44 : 56

// Порог «почти конец» в долях высоты вьюпорта: 0.5 = половина экрана.
const NEAR_END_RATIO = 0.5
// Отступ от клавиатуры, когда поле поднимают в видимую область.
const KEYBOARD_SCROLL_OFFSET = 16

const SCROLL_TEST_ID = 'form-scroll-view'

/**
 * Скроллящееся тело формы с keyboard-avoidance. На iOS оборачивает ScrollView
 * в KeyboardAvoidingView с поведением padding, считая offset от safe-area сверху
 * и высоты шапки стека. На Android отдельный KAV не нужен: MainActivity объявлена
 * с adjustResize, поэтому контент уже доступен над клавиатурой.
 * @param props - Пропсы скроллящегося тела формы.
 * @param props.children - Содержимое формы (поля, блоки).
 * @param props.contentContainerStyle - Внутренний отступ контейнера ScrollView формы;
 * снизу к нему добавляется bottom safe-area inset (прозрачный системный navbar).
 * @param props.onNearEnd - Вызывается при приближении к низу; повторно — только
 * после роста высоты контента (то есть после подгрузки новой порции).
 * @param props.onSubmit - Отправка формы по Enter (hardware-клавиатура/web).
 * Публикуется в `FormSubmitContext` для однострочных `FormField`.
 */
export const FormScrollView = ({
  children,
  contentContainerStyle,
  onNearEnd,
  onSubmit,
}: {
  children: ReactNode
  contentContainerStyle?: StyleProp<ViewStyle>
  onNearEnd?: () => void
  onSubmit?: () => void
}) => {
  const { currentTheme } = useTheme()
  const insets = useSafeAreaInsets()
  const isIos = Platform.OS === 'ios'
  const onNearEndRef = useRef(onNearEnd)
  const firedAtHeightRef = useRef<null | number>(null)
  const scrollRef = useRef<null | ScrollViewInstance>(null)

  useEffect(() => {
    onNearEndRef.current = onNearEnd
  }, [onNearEnd])

  // RN measures the focused field against the keyboard and scrolls it into the
  // visible strip; the offset keeps a little air under the field. Web's
  // ScrollView has no such responder, so the helper stays inert there.
  const scrollFieldIntoView = useCallback((event: FocusEvent) => {
    const node = event.target
    const scroll = scrollRef.current
    if (
      typeof node !== 'number' ||
      scroll === null ||
      typeof scroll.scrollResponderScrollNativeHandleToKeyboard !== 'function'
    )
      return

    scroll.scrollResponderScrollNativeHandleToKeyboard(node, KEYBOARD_SCROLL_OFFSET, true)
  }, [])

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!onNearEndRef.current) return

    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent
    const distanceFromEnd = contentSize.height - (contentOffset.y + layoutMeasurement.height)

    if (distanceFromEnd > layoutMeasurement.height * NEAR_END_RATIO) {
      firedAtHeightRef.current = null

      return
    }

    if (firedAtHeightRef.current === contentSize.height) return

    firedAtHeightRef.current = contentSize.height
    onNearEndRef.current()
  }, [])

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <FormSubmitContext.Provider value={onSubmit ?? null}>
        <FormFieldScrollProvider value={scrollFieldIntoView}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={isIos ? 'padding' : undefined}
            keyboardVerticalOffset={isIos ? insets.top + NAV_HEADER_HEIGHT : 0}
          >
            <ScrollView
              ref={scrollRef}
              testID={SCROLL_TEST_ID}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps='handled'
              style={{ backgroundColor: currentTheme.background }}
              contentContainerStyle={withBottomInset(contentContainerStyle, insets.bottom)}
            >
              {children}
            </ScrollView>
          </KeyboardAvoidingView>
        </FormFieldScrollProvider>
      </FormSubmitContext.Provider>
    </InsetSyncView>
  )
}
