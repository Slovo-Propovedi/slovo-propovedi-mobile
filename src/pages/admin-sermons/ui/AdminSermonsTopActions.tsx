import Ionicons from '@expo/vector-icons/Ionicons'
import { type Ref, useCallback } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { RefreshButton } from 'shared/ui'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'

// Compact renders these in the list header; wide floats them in WideTopActions.
export const AdminSermonsTopActions = ({ onCreate }: { onCreate: () => void }) => {
  const { currentTheme } = useTheme()
  const registerAction = useFocusTargetRegistration('pageAction')
  const actionRef: Ref<ViewInstance> = useCallback(
    (node: null | ViewInstance) => registerAction(Platform.OS === 'web' ? node : null),
    [registerAction],
  )

  return (
    <>
      <RefreshButton />
      <IconButton
        ref={actionRef}
        onPress={onCreate}
        accessibilityLabel='Загрузить проповедь'
        Icon={<Ionicons size={24} name='add-outline' color={currentTheme.primary} />}
      />
    </>
  )
}
