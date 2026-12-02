import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card.
// Pure announcement cards, so they carry no route or target and start on any screen.
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'Поиск переехал на отдельную страницу: поле ввода вверху, переключатель области «Слушать/Читать» — рядом с ним, ниже — недавние запросы. Поле не открывает клавиатуру само при входе: печатать можно после тапа по полю.',
      title: 'Поиск отдельной страницей',
    },
    {
      text: 'Поле оформлено стеклянной пилюлей с лупой, рядом — кнопки микрофона и очистки. Пока вы печатаете, подсказки раскрываются прямо под полем в потоке страницы: тап по подсказке только дополняет запрос, не закрывая клавиатуру и не уводя со страницы.',
      title: 'Поле и подсказки',
    },
    {
      text: 'После отправки запроса под полем разворачиваются вкладки «Проповеди», «Плейлисты», «Проповедники»: выбранная группа показывает полный список с бесконечной прокруткой, а пилюля области остаётся рядом с полем.',
      title: 'Вкладки результатов',
    },
    {
      text: 'Экран плейлиста продолжает обложку: фон окрашивается в её доминирующий цвет, обложка растворяется в нём, а под заголовком — пилюля запуска, кнопка офлайн-скачивания и кнопка перехода к списку. Описание раскрывается по «ЕЩЁ».',
      title: 'Плейлист в цветах обложки',
    },
  ],
  title: 'Что нового',
}
