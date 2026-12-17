import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'

const ICON_SIZE = 22

// Компактная кнопка входа в интерфейс администратора в шапке экрана «Ещё».
// Рендерится только для аутентифицированных admin/moderator (см. MoreScreen).
export const AdminPanelButton = ({ buttonRef }: { buttonRef?: Ref<ViewInstance> }) => {
  const router = useRouter()
  const { currentTheme } = useTheme()

  return (
    <IconButton
      ref={buttonRef}
      accessibilityLabel='В админ панель'
      onPress={() => router.push('/admin')}
      Icon={<Ionicons size={ICON_SIZE} name='shield-outline' color={currentTheme.primary} />}
    />
  )
}
