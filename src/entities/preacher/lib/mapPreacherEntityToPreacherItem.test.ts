import { preachersMocks } from 'shared/api/generated'
import { mapPreacherEntityToPreacherItem } from './mapPreacherEntityToPreacherItem'

describe('mapPreacherEntityToPreacherItem', () => {
  test('maps id, name and avatar url', () => {
    const entity = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: 'https://example.org/avatar.jpg',
      id: 'preacher-1',
      name: 'Иоанн Златоуст',
    })

    expect(mapPreacherEntityToPreacherItem(entity)).toEqual({
      avatar: 'https://example.org/avatar.jpg',
      id: 'preacher-1',
      name: 'Иоанн Златоуст',
    })
  })

  test('keeps a null avatar as null', () => {
    const entity = preachersMocks.getPreacherControllerFindOneResponseMock({ avatar: null })

    expect(mapPreacherEntityToPreacherItem(entity)).toEqual({
      avatar: null,
      id: entity.id,
      name: entity.name,
    })
  })
})
