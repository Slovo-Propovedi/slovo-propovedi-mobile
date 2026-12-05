jest.mock('inset-sync', () => ({
  INSET_SYNC_MODULE_NAME: 'InsetSync',
  INSET_SYNC_VIEW_NAME: 'InsetSyncView',
  isInsetSyncAvailable: jest.fn(() => false),
}))
