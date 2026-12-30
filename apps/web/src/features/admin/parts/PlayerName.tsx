import { Link } from 'react-router-dom'

export const PlayerName = ({ player: { id, name } }: { player: { id: string; name: string } }) => <Link className="adm-name" to={`/admin/players/${id}`}>{name}</Link>
