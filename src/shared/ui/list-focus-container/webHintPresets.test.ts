import {
  ARROW_HINT_PRESETS,
  BACK_LIST_HINTS,
  FULLSCREEN_QUEUE_HINTS,
  LISTEN_SLIDER_CARD_HINTS,
  LISTEN_SLIDER_HINTS,
  PLAYLIST_TRACK_HINTS,
  SEARCH_RESULT_HINTS,
} from './webHintPresets'

describe('web keyboard hint presets', () => {
  test('listen sliders point Tab at the player and arrows between sliders', () => {
    expect(LISTEN_SLIDER_HINTS).toEqual([
      { action: 'к плееру', key: 'Tab' },
      { action: 'между слайдерами', key: '↑/↓' },
    ])
  })

  test('listen slider cards add horizontal roving between cards', () => {
    expect(LISTEN_SLIDER_CARD_HINTS).toEqual([
      { action: 'к плееру', key: 'Tab' },
      { action: 'между слайдерами', key: '↑/↓' },
      { action: 'между карточками', key: '←/→' },
    ])
  })

  test('playlist tracks point Tab at the player and arrows along the list', () => {
    expect(PLAYLIST_TRACK_HINTS).toEqual([
      { action: 'к плееру', key: 'Tab' },
      { action: 'по списку', key: '↑/↓' },
    ])
  })

  test('stack-page lists point Tab at the back button and arrows along the list', () => {
    expect(BACK_LIST_HINTS).toEqual([
      { action: 'к кнопке назад', key: 'Tab' },
      { action: 'по списку', key: '↑/↓' },
    ])
  })

  test('search results point Tab at the player and arrows along the results', () => {
    expect(SEARCH_RESULT_HINTS).toEqual([
      { action: 'к плееру', key: 'Tab' },
      { action: 'по результатам', key: '↑/↓' },
    ])
  })

  test('the fullscreen queue exits the list with Tab and roves its tracks with arrows', () => {
    expect(FULLSCREEN_QUEUE_HINTS).toEqual([
      { action: 'выход из списка', key: 'Tab' },
      { action: 'по трекам', key: '↑/↓' },
    ])
  })

  test('per-element arrow hints cover only groups without a region chip', () => {
    expect(ARROW_HINT_PRESETS).toEqual({
      pill: [{ action: 'по кнопкам', key: '←/→' }],
      tabbar: [{ action: 'по вкладкам', key: '←/→' }],
    })
  })
})
