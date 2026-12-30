import { Shelves, type ShelvesProps } from './Shelves'
import { useShelf } from './useShelf'

type Props = Pick<ShelvesProps, 'renderTile' | 'team'> & { evolving?: boolean }

// The shelves on their own, for looking through everybody
export const RosterBrowser = ({ renderTile, evolving, team }: Props) => <Shelves shelf={useShelf({ evolving, team })} renderTile={renderTile} team={team} />
