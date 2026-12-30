// How far your own one has come
export const CrewStars = ({ star, most }: { star: number; most: number }) => (
  <span className="crew-stars" role="img" aria-label={`${star} of ${most} stars`}>
    {Array.from({ length: most }, (_, i) => <i key={i} data-on={i < star || undefined} data-new={i === star - 1 || undefined} />)}
  </span>
)
