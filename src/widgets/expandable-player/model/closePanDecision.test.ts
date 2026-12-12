import {
  CLOSE_PAN_ACTIVATION_OFFSET,
  getClosePanDecision,
  PLAYLIST_SCROLLED_THRESHOLD,
} from './closePanDecision'

const SCROLLED = PLAYLIST_SCROLLED_THRESHOLD + 100

describe('getClosePanDecision', () => {
  test('waits until the drag passes the activation offset', () => {
    expect(
      getClosePanDecision({
        isPlaylistOpen: true,
        scrollY: 0,
        translationY: CLOSE_PAN_ACTIVATION_OFFSET - 1,
      }),
    ).toBe('wait')
  })

  test('activates a downward drag over the cover view', () => {
    expect(
      getClosePanDecision({
        isPlaylistOpen: false,
        scrollY: SCROLLED,
        translationY: CLOSE_PAN_ACTIVATION_OFFSET,
      }),
    ).toBe('activate')
  })

  test('activates a downward drag over an open queue sitting at the top', () => {
    expect(
      getClosePanDecision({
        isPlaylistOpen: true,
        scrollY: 0,
        translationY: CLOSE_PAN_ACTIVATION_OFFSET,
      }),
    ).toBe('activate')
  })

  test('fails the drag when the open list is scrolled: the list wins', () => {
    expect(
      getClosePanDecision({
        isPlaylistOpen: true,
        scrollY: SCROLLED,
        translationY: SCROLLED,
      }),
    ).toBe('fail')
  })

  test('treats a hair of scroll as scrolled', () => {
    expect(
      getClosePanDecision({
        isPlaylistOpen: true,
        scrollY: PLAYLIST_SCROLLED_THRESHOLD + 1,
        translationY: CLOSE_PAN_ACTIVATION_OFFSET,
      }),
    ).toBe('fail')
  })

  test('fails an upward drag so the list keeps it', () => {
    expect(
      getClosePanDecision({
        isPlaylistOpen: true,
        scrollY: 0,
        translationY: -CLOSE_PAN_ACTIVATION_OFFSET,
      }),
    ).toBe('fail')
  })
})
