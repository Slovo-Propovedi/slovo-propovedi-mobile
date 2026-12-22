import Ionicons from '@expo/vector-icons/Ionicons'
import { type Ref, useCallback, useState } from 'react'
import { Text, View, type ViewInstance } from 'react-native'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { useTvModalFocusRole } from 'shared/ui'
import { IconButton } from 'shared/ui/icon-button'
import { PressableButton } from 'shared/ui/pressable-button/PressableButton'
import { useTheme } from 'shared/ui/theme'
import { type OnboardingStep } from '../lib/scenarios'
import { useStepText } from '../lib/useStepText'
import { useTourPrimaryFocus } from '../lib/useTourPrimaryFocus'
import { resolveWaitHint } from '../lib/waitHint'
import { styles } from './TourTooltip.styles'

export const TourTooltip = ({
  displayIndex,
  displayTotal,
  focusKey = '',
  isFirstVisible,
  isLastVisible,
  isWaitSatisfied,
  onClose,
  onNext,
  onPrev,
  primaryActionRef,
  step,
}: {
  displayIndex: number
  displayTotal: number
  focusKey?: string
  isFirstVisible: boolean
  isLastVisible: boolean
  isWaitSatisfied: boolean
  onClose: () => void
  onNext: () => void
  onPrev: () => void
  primaryActionRef?: Ref<ViewInstance>
  step: OnboardingStep
}) => {
  const { currentTheme } = useTheme()
  const text = useStepText(step.text)
  const isWaiting = step.waitFor !== undefined && !isWaitSatisfied
  const waitHint = resolveWaitHint(step.waitFor)
  const [primaryNode, setPrimaryNode] = useState<null | ViewInstance>(null)
  const setPrimaryRef = useTvModalFocusRole<ViewInstance>('primary', primaryActionRef)
  const setLocalPrimaryNode = useCallback((node: null | ViewInstance) => setPrimaryNode(node), [])
  const setPrimaryNodeRef = useMergedRef<ViewInstance>(setPrimaryRef, setLocalPrimaryNode)
  useTourPrimaryFocus({ focusKey, node: primaryNode })

  return (
    <View style={[styles.card, { backgroundColor: currentTheme.surface }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: currentTheme.text }]}>{step.title}</Text>
        <IconButton
          onPress={onClose}
          accessibilityLabel='Завершить обзор'
          Icon={<Ionicons size={22} name='close-outline' color={currentTheme.text} />}
        />
      </View>
      <Text style={[styles.text, { color: currentTheme.text }]}>{text}</Text>
      <Text style={[styles.counter, { color: currentTheme.textMuted }]}>
        {`Шаг ${displayIndex + 1} из ${displayTotal}`}
      </Text>
      <View style={styles.buttons}>
        {isFirstVisible ? null : (
          <PressableButton onPress={onPrev} style={styles.secondaryButton}>
            <Text style={[styles.secondaryText, { color: currentTheme.text }]}>Назад</Text>
          </PressableButton>
        )}
        {isWaiting ? (
          <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{waitHint}</Text>
        ) : (
          <PressableButton
            onPress={onNext}
            ref={setPrimaryNodeRef}
            focusRingVariant='contrast'
            style={[styles.primaryButton, { backgroundColor: currentTheme.primary }]}
          >
            <Text style={[styles.primaryText, { color: currentTheme.onPrimary }]}>
              {isLastVisible ? 'Готово' : 'Далее'}
            </Text>
          </PressableButton>
        )}
      </View>
    </View>
  )
}
