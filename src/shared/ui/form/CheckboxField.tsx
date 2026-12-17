import { Checkbox } from 'expo-checkbox'
import { Text, View } from 'react-native'
import { type ListFocusGate } from '../../lib/list-navigation'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { withAlpha } from '../theme/withAlpha'
import { TouchableItem } from '../touchable-item'
import { formStyles } from './formStyles'

const FOCUSED_ROW_ALPHA = 0.12

// Чекбокс формы с подписью и необязательной подсказкой под строкой; тап по
// всей строке переключает значение. Сам чекбокс неинтерактивен
// (`pointerEvents='none'`): иначе нативная/web-галочка перехватывает тап и
// состояние не меняется — нажатие должно обрабатывать только обёртка строки
// (один обработчик, без двойного переключения). На TV глиф тоже должен быть вне
// D-pad-фокуса (`focusable={false}`): иначе фокус садится на вложенный Pressable
// без кольца и без обработчика, а OK проглатывается. `disabled` отключает тап
// (нет переключения) и приглушает подпись; `hint` объясняет причину.
export const CheckboxField = ({
  disabled = false,
  hint,
  label,
  listFocus,
  onChange,
  value,
}: {
  disabled?: boolean
  hint?: string
  label: string
  /** Opt-in keyboard focus gate: roving tab stop and row highlight. */
  listFocus?: ListFocusGate
  onChange: (value: boolean) => void
  value: boolean
}) => {
  const { currentTheme } = useTheme()

  return (
    <View>
      <TouchableItem
        disabled={disabled}
        noDisabledBackground
        ref={listFocus?.rowRef}
        onBlur={listFocus?.onBlur}
        onFocus={listFocus?.onFocus}
        tabIndex={listFocus?.tabIndex}
        onPress={() => onChange(!value)}
        accessibilityState={{ checked: value, disabled }}
        style={[
          formStyles.checkboxRow,
          listFocus?.highlighted === true && {
            backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA),
          },
        ]}
      >
        <Checkbox
          value={value}
          focusable={false}
          pointerEvents='none'
          style={formStyles.checkbox}
          color={value ? currentTheme.primary : currentTheme.textMuted}
        />
        <Text
          style={[
            formStyles.checkboxLabel,
            { color: disabled ? currentTheme.textMuted : currentTheme.text },
          ]}
        >
          {label}
        </Text>
      </TouchableItem>
      {hint ? (
        <Text style={[formStyles.hint, { color: currentTheme.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  )
}
