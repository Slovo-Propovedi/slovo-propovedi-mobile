# Экран «Вход в интерфейс администратора»

**Маршрут:** `/admin/login`
**Файлы:** `app/admin/login.tsx` → `export { AdminLoginScreen as default }` из `pages/admin-login`
**Статус:** готов

## Что делает

Форма входа в интерфейс администратора: логин/пароль, проверка роли, уведомление об успехе и возврат на «Ещё».

## Что показывается

- **Safe-area (боковые):** корень обёрнут в `InsetSyncView` с `edges={INSET_SYNC_LATERAL_EDGES}` — боковые края (вырез камеры слева, системный навбар справа) паддит обёртка, верх остаётся за нативной шапкой стека (двойного верхнего паддинга нет); низ — прежний `insets.bottom`. См. [../features/inset-sync.md](../features/inset-sync.md).

`AdminLoginScreen` (`src/pages/admin-login/ui/AdminLoginScreen.tsx`):

- заголовок «Вход в интерфейс администратора» и подсказка;
- поля `AdminLoginField` (`AdminLoginField.tsx`): «Имя пользователя» и «Пароль» (`secureTextEntry`); поле «Имя пользователя» получает авто-фокус при открытии экрана (`autoFocus`), клавиатура показывается сразу;
- поле «Пароль» использует Android-специфичный токен `autoComplete='password'` вместо `'current-password'`: нативный Android-менеджер не знает `'current-password'` и исключает поле из системного автозаполнения (KeePassDX и др.);
- при возврате фокуса на экран оба поля перемонтируются через `<View key>` (хук `useAndroidAutofillRemountKey`, `src/pages/admin-login/lib/useAndroidAutofillRemountKey.ts`) — обход бага [react-native-screens#3130](https://github.com/software-mansion/react-native-screens/issues/3130): на Fabric сфокусированный `EditText` пропадает из `AssistStructure` после навигации и системное автозаполнение не срабатывает; обход можно удалить после фикса апстрима (см. `docs/debt.md`);
- баннер ошибки (красный текст) при неудачном входе или отсутствии прав;
- кнопка «Войти» (primary-цвет, `ActivityIndicator` во время отправки, неактивна при пустых полях).

Enter на hardware-клавиатуре/web: в поле «Имя пользователя» (`returnKeyType='next'`) переводит фокус на «Пароль»; в поле «Пароль» (`returnKeyType='go'`) отправляет форму, если она валидна (та же проверка `canSubmit`, что и у кнопки).

**Клавиатура:** окно под IME не сжимается (`windowSoftInputMode=pan`), контент получает клавиатурный паддинг (`KeyboardInsetPadding` по общему `keyboardScrollInsetSv`), жест по экрану скрывает клавиатуру (`keyboardDismissMode='on-drag'`), тапы по полям и кнопке «Войти» проходят сразу при поднятой клавиатуре (`keyboardShouldPersistTaps='handled'`). Фокус-скролл подключён через общий хук `useKeyboardFieldScroll` (`src/shared/ui/form/lib/useKeyboardFieldScroll.ts`): `ScrollView` слушает `onScroll`/`onContentSizeChange`, `FormFieldScrollProvider` раздаёт `scrollFieldIntoView` полям `AdminLoginField`, и поле под фокусом прокручивается над клавиатурой после её появления (ручное измерение позиции + `scrollTo` на Android). Кнопка отправки вынесена в `AdminLoginSubmitButton.tsx`. После успешного входа клавиатура скрывается перед уходом на `/more` (`Keyboard.dismiss()`): следующий экран открывается без висящей поверх табов и плеера клавиатуры.

## Откуда данные

- Экшены `signIn` и атомы `authStatusAtom`/`authUserAtom` из `entities/auth`.
- Сервер — `authControllerSignIn` (`POST /auth/login`) через `shared/api`.
- Ошибки — текст из `getErrorMessage` (`shared/lib/error-utils`).
- Уведомление об успехе — `showToast('Вход выполнен')` (`shared/model`), глобальный `Toast` (рендерится в `app/_RootLayout.tsx`).

## Куда можно перейти

- Успешный вход (роль admin/moderator) → показывается тост «Вход выполнен», затем `router.replace('/more')`. В `/admin` после входа **не** переходим. Экшен `signIn` дополнительно рефетчит фича-флаги (`entities/feature-flags/@x/auth`), поэтому гейтед-таб «Читать» открывается сразу по персональному срезу, без возврата в foreground (см. [../features/feature-flags.md](../features/feature-flags.md)).
- Роль `user` → вход отклоняется («Нет доступа к интерфейсу администратора»), токены не сохраняются.
- Шапка экрана — кнопка «Назад» (`HeaderBackButton`, фолбэк `/settings`).

## Состояния

- Загрузка: индикатор внутри кнопки, поля остаются доступными. Пока `authStatus === 'loading'` и мы на `/admin/login`, экран входа остаётся смонтированным (спиннер показывается только для неразрешённой сессии на защищённых маршрутах).
- Ошибка: баннер над полями, токены/кэш не записываются.
- Успех: тост + возврат на «Ещё».

## Связанные документы

- [admin-home.md](./admin-home.md)
- [../contracts/rest-api.md](../contracts/rest-api.md)
- [../contracts/storage.md](../contracts/storage.md)
