/** Browser-picked absolute identities must not be reinterpreted as draft paths. */
export function isAbsoluteFilePath(path: string): boolean {
  return /^(?:\/|[a-z]:[\\/]|\\\\)/i.test(path)
}
