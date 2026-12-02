import { useTourActionRegistrar } from 'features/onboarding'

/**
 * Registers the playlist share modal's tour actions: the tour opens the modal
 * from the island share button and closes it on the final card.
 * @param openShareModal - Opens the share modal for the current playlist.
 * @param closeShareModal - Hides the share modal.
 */
export const usePlaylistShareTourActions = (
  openShareModal: () => void,
  closeShareModal: () => void,
) => {
  useTourActionRegistrar('open-playlist-share', openShareModal)
  useTourActionRegistrar('close-playlist-share', closeShareModal)
}
