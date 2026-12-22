import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { sermonsMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { type SermonSearchState } from '../lib/useSermonSearch'
import { SermonPicker } from './SermonPicker'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

const buildSermons = () => {
  const source = sermonsMocks.getSermonControllerFindOneResponseMock()

  return [
    { ...source, id: 's1', title: 'Проповедь 1' },
    { ...source, id: 's2', title: 'Проповедь 2' },
  ]
}

const searchState: SermonSearchState = {
  hasMore: false,
  isError: false,
  isLoading: false,
  isLoadingMore: false,
  loadMore: () => Promise.resolve(),
  loadMoreFailed: false,
  sermons: buildSermons(),
}

describe('<SermonPicker> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('roves checkbox rows inside the sheet chain and skips the list on Tab', async () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    const sheetMenuNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }

    await renderWithProviders(
      <>
        <SermonPicker
          search=''
          selectedIds={[]}
          onToggle={jest.fn()}
          selectedSermons={[]}
          searchState={searchState}
          onSearchChange={jest.fn()}
        />
        <FocusChainProbe slot='sheetMenu' node={sheetMenuNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Проповедь 2').props.style,
    )?.backgroundColor

    expect(findRowedElement('Проповедь 1').props.tabIndex).toBe(0)
    expect(findRowedElement('Проповедь 2').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement('Проповедь 1').props.onFocus()
    })
    expect(
      StyleSheet.flatten(findRowedElement('Проповедь 1').props.style)?.backgroundColor,
    ).not.toBe(baseBackground)

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Проповедь 2').props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(sheetMenuNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Проповедь 1').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Проповедь 1').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Проповедь 2').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Проповедь 1').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Проповедь 1').props.tabIndex).toBe(0)
      expect(findRowedElement('Проповедь 2').props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Проповедь 1').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
