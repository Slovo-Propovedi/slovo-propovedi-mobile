import { buildSermonShareUrl, useSermonShare } from '../../lib/sermonShare'
import { ShareLinkModal } from '../share-link-modal/ShareLinkModal'

const SHARE_MODAL_TITLE = 'Поделиться проповедью'

// The single-sermon share dialog: wires the sermon link and the share/copy
// actions into the generic modal, so every surface (player menu, track menus)
// opens the same dialog instead of rebuilding it.
export const SermonShareModal = ({
  isVisible,
  onClose,
  sermon,
}: {
  isVisible: boolean
  onClose: () => void
  sermon: { id: string; title: string }
}) => {
  const { copyShareLink, sendShareLink } = useSermonShare(sermon)

  return (
    <ShareLinkModal
      onClose={onClose}
      isVisible={isVisible}
      title={SHARE_MODAL_TITLE}
      onCopy={() => void copyShareLink()}
      url={buildSermonShareUrl(sermon.id)}
      onShare={() => void sendShareLink()}
    />
  )
}
