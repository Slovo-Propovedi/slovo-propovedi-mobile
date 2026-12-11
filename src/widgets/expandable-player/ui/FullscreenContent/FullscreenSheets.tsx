import { SoundSettingsBottomSheet } from '../SoundSettingsBottomSheet/SoundSettingsBottomSheet'

// Sound-settings sheet layered above the fullscreen player. The queue no longer
// has a fullscreen sheet: it renders inline inside the content (PlaylistInlineView).
// The collapsed mini player keeps its own sheet host (MiniPlayerSheetHost).
export const FullscreenSheets = ({
  closeSoundSettings,
  showSoundSettings,
}: {
  closeSoundSettings: () => void
  showSoundSettings: boolean
}) => (showSoundSettings ? <SoundSettingsBottomSheet onClose={closeSoundSettings} /> : null)
