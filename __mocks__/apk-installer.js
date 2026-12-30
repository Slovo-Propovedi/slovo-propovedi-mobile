jest.mock('apk-installer', () => ({
  canRequestPackageInstalls: jest.fn(async () => true),
  getApplicationId: jest.fn(async () => null),
  installApk: jest.fn(async () => ({ status: 'success' })),
  isApkInstallerAvailable: jest.fn(() => true),
  openInstallPermissionSettings: jest.fn(async () => {}),
}))
