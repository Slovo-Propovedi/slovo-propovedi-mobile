import { type ReactNode, useCallback, useEffect, useRef } from 'react'
import {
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
import { KeyboardInsetPadding } from '../keyboard/KeyboardInsetPadding'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FormFieldScrollProvider } from './formFieldScrollContext'
import { FormSubmitContext } from './formSubmitContext'
import { useFieldScrollIntoView } from './lib/useFieldScrollIntoView'
import { useKeyboardHeightRef } from './lib/useKeyboardHeightRef'

// Высота заголовка нативного стека без safe-area: iOS — 44pt (large title
// выключен в этой навигации), Android — 56dp. Нужна для keyboardVerticalOffset
// на iOS, чтобы поле не уезжало под шапку при поднятой клавиатуре.
const NAV_HEADER_HEIGHT = Platform.OS === 'ios' ? 44 : 56

// Порог «почти конец» в долях высоты вьюпорта: 0.5 = половина экрана.
const NEAR_END_RATIO = 0.5

const SCROLL_TEST_ID = 'form-scroll-view'

/**
 * Скроллящееся тело формы с keyboard-avoidance. На iOS оборачивает ScrollView
 * в KeyboardAvoidingView с поведением padding, считая offset от safe-area сверху
 * и высоты шапки стека. На Android KAV не нужен: edge-to-edge не сжимает окно
 * под клавиатуру, поэтому дети получают анимированный паддинг высотой клавиатуры
 * (`KeyboardInsetPadding`), а фокус поля прокручивает его над клавиатурой.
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
  const isAndroid = Platform.OS === 'android'
  const onNearEndRef = useRef(onNearEnd)
  const firedAtHeightRef = useRef<null | number>(null)
  const scrollRef = useRef<null | ScrollViewInstance>(null)
  const keyboardHeightRef = useKeyboardHeightRef()
  const { handleContentSizeChange, offsetRef, scrollFieldIntoView } = useFieldScrollIntoView(
    keyboardHeightRef,
    scrollRef,
  )

  useEffect(() => {
    onNearEndRef.current = onNearEnd
  }, [onNearEnd])

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent
      offsetRef.current = contentOffset.y

      if (!onNearEndRef.current) return
      const distanceFromEnd = contentSize.height - (contentOffset.y + layoutMeasurement.height)

      if (distanceFromEnd > layoutMeasurement.height * NEAR_END_RATIO) {
        firedAtHeightRef.current = null

        return
      }

      if (firedAtHeightRef.current === contentSize.height) return

      firedAtHeightRef.current = contentSize.height
      onNearEndRef.current()
    },
    [offsetRef],
  )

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
              keyboardDismissMode='on-drag'
              keyboardShouldPersistTaps='handled'
              onContentSizeChange={handleContentSizeChange}
              style={{ backgroundColor: currentTheme.background }}
              contentContainerStyle={withBottomInset(contentContainerStyle, insets.bottom)}
            >
              {isAndroid ? <KeyboardInsetPadding>{children}</KeyboardInsetPadding> : children}
            </ScrollView>
          </KeyboardAvoidingView>
        </FormFieldScrollProvider>
      </FormSubmitContext.Provider>
    </InsetSyncView>
  )
}
