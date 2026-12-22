import { createCtx } from '@reatom/framework'
import { act, fireEvent, within } from '@testing-library/react-native'
import { useState } from 'react'
import { Platform, StyleSheet, Text } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID } from '../focus-ring/FocusRing'
import { CollapsibleGroup } from './CollapsibleGroup'

const TITLE = 'Заголовок'
const SUBTITLE = 'Подзаголовок'
const CHILD = 'Содержимое'
const TITLE_NAME = /Заголовок/
const MISSING_RING_HOST = 'focus ring has no host container'

const renderGroup = (
  onToggle: () => void,
  expanded = false,
  { armed = false }: { armed?: boolean } = {},
) => {
  const ctx = createCtx()
  if (armed) isKeyboardFocusAtom(ctx, true)

  return renderWithProviders(
    <CollapsibleGroup title={TITLE} subtitle={SUBTITLE} expanded={expanded} onToggle={onToggle}>
      <Text>{CHILD}</Text>
    </CollapsibleGroup>,
    { ctx },
  )
}

const StatefulGroup = ({ initialExpanded }: { initialExpanded: boolean }) => {
  const [expanded, setExpanded] = useState(initialExpanded)

  return (
    <CollapsibleGroup
      title={TITLE}
      subtitle={SUBTITLE}
      expanded={expanded}
      onToggle={() => setExpanded(previous => !previous)}
    >
      <Text>{CHILD}</Text>
    </CollapsibleGroup>
  )
}

describe('<CollapsibleGroup>', () => {
  test('renders the title and subtitle', async () => {
    const { getByText } = await renderGroup(() => {})

    expect(getByText(TITLE)).toBeTruthy()
    expect(getByText(SUBTITLE)).toBeTruthy()
  })

  test('hides the children while collapsed', async () => {
    const { getByRole, queryByText } = await renderGroup(() => {})

    expect(queryByText(CHILD)).toBeNull()
    expect(getByRole('button', { name: TITLE_NAME })).toBeCollapsed()
  })

  test('renders the children and marks the header expanded', async () => {
    const { getByRole, getByText } = await renderGroup(() => {}, true)

    expect(getByText(CHILD)).toBeTruthy()
    expect(getByRole('button', { name: TITLE_NAME })).toBeExpanded()
  })

  test('calls onToggle when the header is pressed', async () => {
    const onToggle = jest.fn()
    const { getByRole } = await renderGroup(onToggle)

    await fireEvent.press(getByRole('button', { name: TITLE_NAME }))

    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  test('renders the whole collapsed item as the single pressable stop', async () => {
    const { getByRole } = await renderGroup(() => {})
    const style = StyleSheet.flatten(getByRole('button', { name: TITLE_NAME }).props.style)

    expect(style?.paddingHorizontal).toBeGreaterThan(0)
    expect(style?.paddingVertical).toBeGreaterThan(0)
  })

  test('expanded group keeps inner controls outside the header pressable stop', async () => {
    const { getByRole, getByText } = await renderGroup(() => {}, true)
    const header = getByRole('button', { name: TITLE_NAME })

    expect(getByText(CHILD)).toBeTruthy()
    expect(within(header).queryByText(CHILD)).toBeNull()
    expect(StyleSheet.flatten(header.props.style)?.paddingHorizontal).toBeUndefined()
  })

  test('draws the ring around the whole collapsed item while the header is focused', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { getByRole, getByTestId, queryByTestId, queryByText } = await renderGroup(
        () => {},
        false,
        { armed: true },
      )
      const header = getByRole('button', { name: TITLE_NAME })

      await act(async () => {
        fireEvent(header, 'focus')
      })

      const ring = getByTestId(FOCUS_RING_TEST_ID)
      const group = ring.parent
      if (group === null) throw new Error(MISSING_RING_HOST)

      expect(within(header).queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
      expect(within(group).getByText(TITLE)).toBeTruthy()
      expect(queryByText(CHILD)).toBeNull()

      await act(async () => {
        fireEvent(header, 'blur')
      })

      expect(queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      restorePlatform.restore()
    }
  })

  test('draws the ring around the whole expanded group while the header is focused', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { getByRole, getByTestId } = await renderGroup(() => {}, true, { armed: true })
      const header = getByRole('button', { name: TITLE_NAME })

      await act(async () => {
        fireEvent(header, 'focus')
      })

      const ring = getByTestId(FOCUS_RING_TEST_ID)
      const group = ring.parent
      if (group === null) throw new Error(MISSING_RING_HOST)

      expect(within(header).queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
      expect(within(group).getByText(TITLE)).toBeTruthy()
      expect(within(group).getByText(CHILD)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('keeps the whole-group ring across expand and collapse while the header stays focused', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = createCtx()
      isKeyboardFocusAtom(ctx, true)
      const { getByRole, getByTestId, getByText, queryByText } = await renderWithProviders(
        <StatefulGroup initialExpanded={false} />,
        { ctx },
      )

      await act(async () => {
        fireEvent(getByRole('button', { name: TITLE_NAME }), 'focus')
      })

      const assertWholeGroupRing = (childVisible: boolean) => {
        const header = getByRole('button', { name: TITLE_NAME })
        const ring = getByTestId(FOCUS_RING_TEST_ID)
        const group = ring.parent
        if (group === null) throw new Error(MISSING_RING_HOST)

        expect(within(header).queryByTestId(FOCUS_RING_TEST_ID)).toBeNull()
        expect(within(group).getByText(TITLE)).toBeTruthy()
        if (childVisible) expect(within(group).getByText(CHILD)).toBeTruthy()
      }

      assertWholeGroupRing(false)

      await act(async () => {
        fireEvent.press(getByRole('button', { name: TITLE_NAME }))
      })

      expect(getByText(CHILD)).toBeTruthy()
      assertWholeGroupRing(true)

      await act(async () => {
        fireEvent.press(getByRole('button', { name: TITLE_NAME }))
      })

      expect(queryByText(CHILD)).toBeNull()
      assertWholeGroupRing(false)
    } finally {
      restorePlatform.restore()
    }
  })
})
