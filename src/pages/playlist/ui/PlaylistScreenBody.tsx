import { type ReactNode } from 'react'
import { FocusRingSurfaceProvider } from 'shared/ui'
import { type ThemeColors } from 'shared/ui/theme'
import { PlaylistLoadingView } from './PlaylistLoadingView'
import { PlaylistScreenContent } from './PlaylistScreenContent'
import { type PlaylistScreenContentProps } from './PlaylistScreenContent.types'
import { PlaylistStatusView } from './PlaylistStatusView'
import { type createStyles } from './styles'

/**
 * Picks the screen state: not-found stub, loading skeleton or the loaded
 * playlist content, all over the same palette-tinted focus surface.
 * @param props - Playlist content wiring, floating header and status flags.
 * @param props.contentProps - Loaded screen wiring shared with the loading view.
 * @param props.floatingHeader - Wide-layout floating header overlay.
 * @param props.isNotFoundStatus - Whether the not-found stub should render.
 * @param props.isStatusOnly - Whether the loaded content is not ready yet.
 * @param props.styles - Theme-derived status styles.
 * @param props.theme - Active theme fallback colors.
 */
export const PlaylistScreenBody = ({
  contentProps,
  floatingHeader,
  isNotFoundStatus,
  isStatusOnly,
  styles,
  theme,
}: {
  contentProps: PlaylistScreenContentProps
  floatingHeader: ReactNode
  isNotFoundStatus: boolean
  isStatusOnly: boolean
  styles: ReturnType<typeof createStyles>
  theme: ThemeColors
}) => (
  <FocusRingSurfaceProvider
    backgroundColor={isStatusOnly ? undefined : contentProps.palette.bottomColor}
  >
    {isStatusOnly ? (
      isNotFoundStatus ? (
        <PlaylistStatusView
          notFound
          theme={theme}
          styles={styles}
          statusBarStyle={contentProps.statusBarStyle}
        />
      ) : (
        <PlaylistLoadingView {...contentProps} />
      )
    ) : (
      <PlaylistScreenContent {...contentProps} />
    )}
    {floatingHeader}
  </FocusRingSurfaceProvider>
)
