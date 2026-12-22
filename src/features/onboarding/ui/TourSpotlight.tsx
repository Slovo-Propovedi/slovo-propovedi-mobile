import { useRef, useState } from 'react'
import { Modal, StyleSheet, View, type ViewInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { TvModalFocusScope } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { type OnboardingStep } from '../lib/scenarios'
import { computeTooltipLayout } from '../lib/tooltipPosition'
import { TOOLTIP_ESTIMATED_HEIGHT } from '../lib/tourHole'
import { type OnboardingTargetRect } from '../model/targets'
import { TapIndicator } from './TapIndicator'
import { TourAreaHighlight } from './TourAreaHighlight'
import { TourDim } from './TourDim'
import { styles } from './TourSpotlight.styles'
import { TourTooltip } from './TourTooltip'

const MODAL_TEST_ID = 'onboarding-tour-modal'
const TAP_MODAL_TEST_ID = 'onboarding-tap-modal'
// Blocking tour window (modal dim + holes + card); with `tapRect` the same Modal
// blinks a tap hint instead, keeping one native window across card → hint.
export const TourSpotlight = ({
  anchorRect,
  displayIndex,
  displayTotal,
  height,
  highlightAreas,
  holes,
  isFirstVisible,
  isLastVisible,
  isWaitingForTarget,
  isWaitSatisfied,
  onClose,
  onNext,
  onPrev,
  step,
  stepKey,
  tapRect,
  width,
}: {
  anchorRect: null | OnboardingTargetRect
  displayIndex: number
  displayTotal: number
  height: number
  highlightAreas: boolean
  holes: OnboardingTargetRect[]
  isFirstVisible: boolean
  isLastVisible: boolean
  isWaitingForTarget: boolean
  isWaitSatisfied: boolean
  onClose: () => void
  onNext: () => void
  onPrev: () => void
  step: OnboardingStep
  stepKey: string
  /** The rect the tour "presses": when set, the window blinks a tap hint instead. */
  tapRect?: OnboardingTargetRect
  width: number
}) => {
  const insets = useSafeAreaInsets()
  const [cardHeight, setCardHeight] = useState<null | number>(null)
  const [modalSettleCount, setModalSettleCount] = useState(0)
  const primaryActionRef = useRef<null | ViewInstance>(null)
  const cardKey = `${stepKey}:${isLastVisible ? 'done' : 'next'}`
  const focusKey = `${cardKey}:${modalSettleCount}`
  const { top } = computeTooltipLayout(
    anchorRect,
    cardHeight ?? TOOLTIP_ESTIMATED_HEIGHT,
    height,
    insets.bottom,
    INDENTS.high,
  )
  // A bottom-anchored card (presentOnTop modals) sits below the spotlighted rows
  // instead of next to the hole, so the highlighted list stays visible.
  const isBottomCard = step.presentOnTop === true && step.cardPosition === 'bottom'
  const anchorOffset = isBottomCard ? { bottom: insets.bottom + INDENTS.medium } : { top }

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
      navigationBarTranslucent
      key={step.presentOnTop === true ? stepKey : undefined}
      onShow={() => setModalSettleCount(count => count + 1)}
      animationType={tapRect === undefined ? 'fade' : 'none'}
      testID={tapRect === undefined ? MODAL_TEST_ID : TAP_MODAL_TEST_ID}
    >
      {tapRect !== undefined ? (
        <View pointerEvents='none' style={StyleSheet.absoluteFill}>
          <TapIndicator rect={tapRect} />
        </View>
      ) : (
        <TvModalFocusScope
          claimKey={cardKey}
          style={styles.container}
          initialFocusRef={primaryActionRef}
        >
          <View style={styles.container}>
            <TourDim width={width} holes={holes} height={height} />
            {highlightAreas
              ? holes.map(rect => <TourAreaHighlight rect={rect} key={`${rect.x}-${rect.y}`} />)
              : null}
            {isWaitingForTarget ? null : (
              <View style={[styles.tooltipAnchor, anchorOffset]}>
                <View
                  style={styles.tooltip}
                  onLayout={event => setCardHeight(event.nativeEvent.layout.height)}
                >
                  <TourTooltip
                    step={step}
                    onPrev={onPrev}
                    onNext={onNext}
                    onClose={onClose}
                    focusKey={focusKey}
                    displayIndex={displayIndex}
                    displayTotal={displayTotal}
                    isLastVisible={isLastVisible}
                    isFirstVisible={isFirstVisible}
                    isWaitSatisfied={isWaitSatisfied}
                    primaryActionRef={primaryActionRef}
                  />
                </View>
              </View>
            )}
          </View>
        </TvModalFocusScope>
      )}
    </Modal>
  )
}
