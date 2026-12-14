import { Entypo } from '@expo/vector-icons'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { type AudioPlayerData } from 'entities/sermon'
import { hapticLight } from 'shared/lib/haptics'
import { IconButton } from 'shared/ui/icon-button'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import { DescriptionWithTimecodes } from './DescriptionWithTimecodes'

const HEADER_OFFSET = 60

const localStyles = StyleSheet.create({
  authorText: {
    color: '#fff',
    fontSize: FONT_SIZES.base,
    lineHeight: FONT_SIZES.base * 1.5,
  },

  content: {
    gap: INDENTS.medium,
  },

  emptyMessage: {
    color: '#9ca3af',
    fontSize: FONT_SIZES.base,
    textAlign: 'center',
  },

  label: {
    color: '#9ca3af',
    fontSize: FONT_SIZES.sm,
    letterSpacing: 1,
    marginBottom: INDENTS.lowest,
    textTransform: 'uppercase',
  },

  targetWrapper: {
    flex: 1,
  },
})

export const DetailsOverlay = ({
  audio,
  insets,
  onClose,
  styles,
}: {
  audio: AudioPlayerData
  insets: { left: number; right: number; top: number }
  onClose: () => void
  styles: ReturnType<typeof createStyles>
}) => {
  const hasContent = Boolean(audio.description) || Boolean(audio.artist)

  return (
    <OnboardingTarget id='player-fullscreen.details' style={localStyles.targetWrapper}>
      <View
        style={[
          styles.descriptionContainer,
          {
            marginLeft: INDENTS.medium + insets.left,
            marginRight: INDENTS.medium + insets.right,
            marginTop: insets.top + HEADER_OFFSET,
          },
        ]}
      >
        <Pressable
          tabIndex={-1}
          focusable={false}
          onPress={onClose}
          onPressIn={hapticLight}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.descriptionCard}>
          <ScrollView contentContainerStyle={localStyles.content}>
            {hasContent ? (
              <>
                {audio.description ? (
                  <View>
                    <Text style={localStyles.label}>Описание</Text>
                    <DescriptionWithTimecodes description={audio.description} />
                  </View>
                ) : null}
                {audio.artist ? (
                  <View>
                    <Text style={localStyles.label}>Проповедник</Text>
                    <Text style={localStyles.authorText}>{audio.artist}</Text>
                  </View>
                ) : null}
              </>
            ) : (
              <Text style={localStyles.emptyMessage}>Нет информации</Text>
            )}
          </ScrollView>
          <IconButton
            onPress={onClose}
            accessibilityLabel='Закрыть детали'
            style={styles.descriptionCloseButton}
            Icon={<Entypo name='cross' style={styles.descriptionCloseIcon} />}
          />
        </View>
      </View>
    </OnboardingTarget>
  )
}
