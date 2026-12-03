/**
 * Visible name of a library file: the last URL segment, falling back to the URL.
 * @param fileUrl - Public file URL.
 */
export const getFileLabel = (fileUrl: string): string => fileUrl.split('/').pop() ?? fileUrl
