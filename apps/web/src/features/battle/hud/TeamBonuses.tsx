import './teamBonuses.css'

// Server format: "Name: what it does"
export function TeamBonuses({ labels }: { labels: string[] }) {
  return labels.map((label) => {
    const [name, ...rest] = label.split(': ')
    return (
      <span key={label} className="team-bonus">
        <b>{name}</b>
        {rest.length > 0 && <span>{rest.join(': ')}</span>}
      </span>
    )
  })
}
