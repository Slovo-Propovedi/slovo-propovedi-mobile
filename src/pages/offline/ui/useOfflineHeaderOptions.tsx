import { useNavigation } from 'expo-router'
import { useLayoutEffect } from 'react'
import { OfflineHeaderActions } from './OfflineHeaderActions'

/**
 * Installs the offline screen's native header right controls: the caching
 * toggle and the offline library menu.
 * @param params - Header action state.
 * @param params.isPlayAllDisabled - Whether the play-all item is disabled.
 * @param params.onPlayAll - Plays the whole offline list.
 */
export const useOfflineHeaderOptions = ({
  isPlayAllDisabled,
  onPlayAll,
}: {
  isPlayAllDisabled: boolean
  onPlayAll: () => void
}) => {
  const navigation = useNavigation()

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <OfflineHeaderActions onPlayAll={onPlayAll} isPlayAllDisabled={isPlayAllDisabled} />
      ),
    })
    return () => {
      navigation.setOptions({ headerRight: undefined })
    }
  }, [isPlayAllDisabled, navigation, onPlayAll])
}
