import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { sectionsMocks } from 'shared/api/generated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  findListFocusContainer,
  findRowedElement,
  installContainerTabDom,
  pressListFocusKey,
} from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { useSectionOptions } from '../lib/useSectionOptions'
import { SectionPicker } from './SectionPicker'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))
jest.mock('../lib/useSectionOptions', () => ({ useSectionOptions: jest.fn() }))

const mockUseSectionOptions = useSectionOptions as jest.MockedFunction<typeof useSectionOptions>

const buildSections = () => {
  const response = sectionsMocks.getSectionControllerFindAllResponseMock()
  const source = response.sections[0]
  if (!source) throw new Error('section mock must carry a section')

  return [
    { ...source, id: 's1', title: 'Раздел 1' },
    { ...source, id: 's2', title: 'Раздел 2' },
  ]
}

describe('<SectionPicker> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    mockUseSectionOptions.mockReturnValue({
      isError: false,
      isLoading: false,
      sections: buildSections(),
    })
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
        <SectionPicker selectedIds={[]} onToggle={jest.fn()} />
        <FocusChainProbe slot='sheetMenu' node={sheetMenuNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
      { ctx },
    )
    const baseBackground = StyleSheet.flatten(
      findRowedElement('Раздел 2').props.style,
    )?.backgroundColor

    expect(findRowedElement('Раздел 1').props.tabIndex).toBe(0)
    expect(findRowedElement('Раздел 2').props.tabIndex).toBe(-1)
    expect(findListFocusContainer().props.tabIndex).toBeUndefined()

    await act(async () => {
      findRowedElement('Раздел 1').props.onFocus()
    })
    expect(StyleSheet.flatten(findRowedElement('Раздел 1').props.style)?.backgroundColor).not.toBe(
      baseBackground,
    )

    await pressListFocusKey('ArrowDown')
    expect(findRowedElement('Раздел 2').props.tabIndex).toBe(0)
    await pressListFocusKey('ArrowUp')
    await pressListFocusKey('ArrowUp')
    expect(sheetMenuNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Раздел 1').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Раздел 1').props.onFocus()
    })
    await pressListFocusKey('ArrowDown')
    await pressListFocusKey('ArrowDown')
    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(findRowedElement('Раздел 2').props.tabIndex).toBe(0)

    await act(async () => {
      findRowedElement('Раздел 1').props.onFocus()
    })
    const env = installContainerTabDom(findListFocusContainer())
    try {
      const event = await pressListFocusKey('Tab')
      expect(env.dom.getActive()?.id).toBe('after')
      expect(event.preventDefault).toHaveBeenCalledTimes(1)
      expect(findRowedElement('Раздел 1').props.tabIndex).toBe(0)
      expect(findRowedElement('Раздел 2').props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(findRowedElement('Раздел 1').props.style)?.backgroundColor).toBe(
        baseBackground,
      )
    } finally {
      env.restore()
    }
  })
})
