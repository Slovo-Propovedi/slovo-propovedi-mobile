import { Ionicons } from '@expo/vector-icons'
import { type ColorValue } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { type PlaylistData } from 'entities/playlist'
import { IconButton } from 'shared/ui/icon-button'
import { resolveColor, useTheme } from 'shared/ui/theme'
import { usePlaylistShare } from '../lib/usePlaylistShare'
import { usePlaylistShareTourActions } from '../lib/usePlaylistShareTourActions'
import { PlaylistShareModal } from './PlaylistShareModal'
import { HEADER_ICON_SIZE, headerMenuButtonStyles } from './styles'

const SHARE_ICON = 'share-outline'
const SHARE_LABEL = 'Поделиться плейлистом'
const SHARE_TARGET_ID = 'playlist.share'

/**
 * Island share trigger. Opens the playlist share modal (QR code, copy and send
 * rows) directly; the system share sheet stays available inside it via
 * «Отправить ссылку».
 * @param props - Sharing source and icon tint.
 * @param props.buildShareUrl - Page-specific link builder; omitted uses the
 *   playlist-id links.
 * @param props.iconColor - Icon tint; defaults to the theme text color.
 * @param props.playlist - Playlist whose link is shared.
 */
export const PlaylistShareButton = ({
  buildShareUrl,
  iconColor,
  playlist,
}: {
  buildShareUrl?: (playlist: PlaylistData) => string
  iconColor?: ColorValue
  playlist: PlaylistData
}) => {
  const { currentTheme } = useTheme()
  const share = usePlaylistShare(playlist, buildShareUrl)

  usePlaylistShareTourActions(share.openShareModal, share.closeShareModal)

  return (
    <>
      <OnboardingTarget id={SHARE_TARGET_ID}>
        <IconButton
          disabled={!share.canShare}
          onPress={share.openShareModal}
          accessibilityLabel={SHARE_LABEL}
          style={headerMenuButtonStyles.button}
          Icon={
            <Ionicons
              name={SHARE_ICON}
              size={HEADER_ICON_SIZE}
              color={resolveColor(iconColor, currentTheme.text)}
            />
          }
        />
      </OnboardingTarget>

      {share.shareUrl !== null && (
        <PlaylistShareModal
          url={share.shareUrl}
          onClose={share.closeShareModal}
          isVisible={share.isShareModalVisible}
          onCopy={() => void share.copyShareLink()}
          onShare={() => void share.sendShareLink()}
        />
      )}
    </>
  )
}
