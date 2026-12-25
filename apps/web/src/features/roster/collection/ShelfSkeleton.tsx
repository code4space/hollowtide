const PLACES = 12

export const ShelfSkeleton = () => (
  <div className="tile-grid" role="status" data-testid="skeleton">
    <span className="sr-only">Loading your Familiars</span>
    {Array.from({ length: PLACES }, (_, index) => <span key={index} className="roost-shelf-blank" />)}
  </div>
)
