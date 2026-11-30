import { act, fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { activeCacheUrlAtom, cacheQueueAtom } from 'entities/offline-cache'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { isOnlineAtom } from 'shared/model'
import { INDENTS } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import { StopAllCachingButton } from './StopAllCachingButton'

const ACCESSIBILITY_LABEL = 'Остановить все закачки'
const QUEUED_URL = 'http://example.com/1.mp3'
const RIGHT_INSET = 12
const TOP_INSET = 8

const styles = {
  stopAllButton: {},
  stopAllIcon: {},
} as unknown as ReturnType<typeof createStyles>

const renderButton = (right = 0) =>
  renderWithProviders(<StopAllCachingButton styles={styles} insets={{ right, top: TOP_INSET }} />)

describe('<StopAllCachingButton>', () => {
  test('renders nothing when queue is empty and no download is active', async () => {
    const { queryByLabelText } = await renderButton()

    expect(queryByLabelText(ACCESSIBILITY_LABEL)).toBeNull()
  })

  test('appears when the cache queue is non-empty', async () => {
    const { ctx, getByLabelText } = await renderButton()

    await act(async () => {
      cacheQueueAtom(ctx, { [QUEUED_URL]: { enqueuedAt: 0, source: 'playlist' } })
    })

    expect(getByLabelText(ACCESSIBILITY_LABEL)).toBeTruthy()
  })

  test('offsets the control from the right safe-area inset', async () => {
    const { ctx } = await renderButton(RIGHT_INSET)

    await act(async () => {
      cacheQueueAtom(ctx, { [QUEUED_URL]: { enqueuedAt: 0, source: 'playlist' } })
    })

    const expectedRight = RIGHT_INSET + INDENTS.medium + 48 + INDENTS.low
    const anchoredNode = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.right === expectedRight,
    )[0]

    expect(anchoredNode).toBeTruthy()
  })

  test('shares the header top offset with the close and help controls', async () => {
    const { ctx } = await renderButton()

    await act(async () => {
      cacheQueueAtom(ctx, { [QUEUED_URL]: { enqueuedAt: 0, source: 'playlist' } })
    })

    const expectedTop = TOP_INSET + INDENTS.low
    const anchoredNode = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.top === expectedTop,
    )[0]

    expect(anchoredNode).toBeTruthy()
  })

  test('appears when a download is active', async () => {
    const { ctx, getByLabelText } = await renderButton()

    await act(async () => {
      activeCacheUrlAtom(ctx, QUEUED_URL)
    })

    expect(getByLabelText(ACCESSIBILITY_LABEL)).toBeTruthy()
  })

  test('press stops all caching and drains the queue', async () => {
    const { ctx, getByLabelText } = await renderButton()

    await act(async () => {
      cacheQueueAtom(ctx, { [QUEUED_URL]: { enqueuedAt: 0, source: 'playlist' } })
    })

    await act(async () => {
      fireEvent.press(getByLabelText(ACCESSIBILITY_LABEL))
    })

    expect(ctx.get(cacheQueueAtom)).toEqual({})
  })

  test('stays enabled while offline', async () => {
    const { ctx, getByLabelText } = await renderButton()

    await act(async () => {
      isOnlineAtom(ctx, false)
      cacheQueueAtom(ctx, { [QUEUED_URL]: { enqueuedAt: 0, source: 'playlist' } })
    })

    const button = getByLabelText(ACCESSIBILITY_LABEL)
    expect(button).toBeTruthy()

    await act(async () => {
      fireEvent.press(button)
    })

    expect(ctx.get(cacheQueueAtom)).toEqual({})
  })
})
