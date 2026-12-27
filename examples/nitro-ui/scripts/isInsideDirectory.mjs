import path from 'node:path'

/** Whether `target` lies inside `directory`, with the separators of `pathApi`'s platform. */
export function isInsideDirectory(directory, target, pathApi = path) {
  const relativePath = pathApi.relative(directory, target)
  return (
    relativePath !== '' &&
    relativePath !== '..' &&
    !relativePath.startsWith(`..${pathApi.sep}`) &&
    !pathApi.isAbsolute(relativePath)
  )
}
