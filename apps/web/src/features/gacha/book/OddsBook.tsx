import type { GachaState } from '@hollowtide/contracts'
import { Modal } from '../../../ui/Modal'
import { TabPanel, Tabs } from '../../../ui/Tabs'
import { Visitors } from './Visitors'
import { WhetherItStays } from './WhetherItStays'
import { WhoComes } from './WhoComes'
import './book.css'

export type Chapter = 'who' | 'stay' | 'visitors'
const CHAPTERS = [{ id: 'who', label: 'Who comes' }, { id: 'stay', label: 'Who stays' }, { id: 'visitors', label: 'Visitors' }] as const

interface Props { chapter: Chapter; state: GachaState; onTurn: (chapter: Chapter) => void; onClose: () => void }

export function OddsBook({ chapter, state, onTurn, onClose }: Props) {
  return (
    <Modal title="The book of the hollows" width="wide" onClose={onClose} testId="odds-sheet">
      <Tabs name="glade-book" label="Chapters" items={CHAPTERS} open={chapter} onOpen={onTurn} />
      <TabPanel name="glade-book" open={chapter} className="glade-book">
        {chapter === 'who' && <WhoComes state={state} />}
        {chapter === 'stay' && <WhetherItStays />}
        {chapter === 'visitors' && <Visitors />}
      </TabPanel>
    </Modal>
  )
}
