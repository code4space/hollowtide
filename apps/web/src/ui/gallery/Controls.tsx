import { useState } from 'react'
import { menuIcon, uiIcon } from '../../lib/art'
import { Button } from '../Button'
import { SectionTitle } from '../SectionTitle'
import { SegmentedControl } from '../SegmentedControl'
import { Slider } from '../Slider'
import { Switch } from '../Switch'
import { TabPanel, Tabs } from '../Tabs'
import { Tooltip } from '../Tooltip'
import { Example } from './Example'

const PAGES = [
  { id: 'day', label: 'Today', badge: 2, badgeLabel: 'ready to claim' },
  { id: 'week', label: 'This week' },
  { id: 'log', label: 'Log', icon: menuIcon('journal') },
] as const

const SORTS = [
  { value: 'level', label: 'Level' },
  { value: 'name', label: 'Name' },
  { value: 'power', label: 'Power' },
] as const

export function Controls() {
  const [page, setPage] = useState<(typeof PAGES)[number]['id']>('day')
  const [sort, setSort] = useState<(typeof SORTS)[number]['value']>('level')
  const [on, setOn] = useState(true)
  const [volume, setVolume] = useState(60)
  return (
    <div className="gallery-grid">
      <Example code='<Tabs name label items open onOpen /> above <TabPanel name open>'>
        <div className="gallery-tabs">
          <Tabs name="gallery" label="Pages" items={PAGES} open={page} onOpen={setPage} />
          <TabPanel name="gallery" open={page} className="pixel panel">This is the page called {page}.</TabPanel>
        </div>
      </Example>
      <Example code='<SegmentedControl label options value onChange />'>
        <SegmentedControl label="Sort by" options={SORTS} value={sort} onChange={setSort} />
      </Example>
      <Example code='<Switch label note checked onChange />'>
        <Switch label="Night watch" note="Only shows who is awake." checked={on} onChange={setOn} />
      </Example>
      <Example code='<Slider label value onChange />'>
        <Slider label="Volume" value={volume} onChange={setVolume} />
      </Example>
      <Example code='<Tooltip tip="..."><button /></Tooltip>'>
        <Tooltip tip={<><b>Bell Shard</b><br />It hums when the fog is near.</>}>
          <Button icon={uiIcon('info')}>Hold or hover</Button>
        </Tooltip>
      </Example>
      <Example code='<SectionTitle icon>'>
        <SectionTitle icon={uiIcon('compass')}>Where to next</SectionTitle>
      </Example>
      <Example code='<input type="radio" /> and "checkbox", drawn by themselves'>
        <label className="row"><input type="radio" name="gallery-tide" defaultChecked />High tide</label>
        <label className="row"><input type="radio" name="gallery-tide" />Low tide</label>
        <label className="row"><input type="checkbox" defaultChecked />Bring a lamp</label>
      </Example>
      <Example code='<label className="field">'>
        <label className="field">Name<input placeholder="Brinepup" /></label>
        <label className="field">
          Element
          <select><option>Any</option><option>Tide</option></select>
        </label>
      </Example>
    </div>
  )
}
