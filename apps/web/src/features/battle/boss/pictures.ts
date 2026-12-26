const shelf = new Map<string, Promise<HTMLImageElement>>()

// Every sheet is read once, and kept
export function pictureFrom(url: string): Promise<HTMLImageElement> {
  const known = shelf.get(url)
  if (known) return known
  const image = new Image()
  image.src = url
  const loading = (image.decode?.() ?? Promise.resolve()).then(() => image)
  loading.catch(() => shelf.delete(url))
  shelf.set(url, loading)
  return loading
}
