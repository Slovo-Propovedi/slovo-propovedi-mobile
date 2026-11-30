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
      text: 'Поиск переехал на отдельную страницу: поле ввода стоит вверху, под ним — переключатель области «Слушать/Читать», а ниже — недавние запросы. Поле больше не открывает клавиатуру само при входе на страницу: печатать можно после тапа по полю.',
      title: 'Поиск отдельной страницей',
    },
    {
      text: 'Поле оформлено стеклянной пилюлей с лупой, рядом — кнопки микрофона и очистки. Пока вы печатаете, подсказки раскрываются прямо под полем в потоке страницы: тап по подсказке только дополняет запрос, не закрывая клавиатуру и не уводя со страницы.',
      title: 'Поле и подсказки',
    },
    {
      text: 'После отправки запроса клавишей поиска переключатель области уступает место вкладкам «Проповеди», «Плейлисты», «Проповедники»: выбранная группа показывает полный список с бесконечной прокруткой, а поле хранит отправленный запрос с названием области.',
      title: 'Вкладки результатов',
    },
  ],
  title: 'Что нового',
}
