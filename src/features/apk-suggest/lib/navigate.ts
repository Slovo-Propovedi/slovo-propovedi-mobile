// Top-level navigation is the download trigger: the landing serves /apk/* with
// Content-Disposition: attachment, so the browser downloads instead of leaving
// the page. The web-only guard keeps the helper inert in native/test runtimes.
export const navigateTo = (url: string): void => {
  if (typeof window === 'undefined') return

  window.location.assign(url)
}
