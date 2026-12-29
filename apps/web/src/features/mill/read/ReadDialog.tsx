import { useId, useMemo, useState } from 'react'
import type { Book, CreatureView, MillView, ReadResult } from '@hollowtide/contracts'
import { useReadBookMutation } from '../../../api/endpoints'
import { useOwnSounds } from '../../../audio/OwnSounds'
import { usePart } from '../../../audio/usePart'
import { resourceIcon, uiIcon } from '../../../lib/art'
import { whoIs } from '../../../life/who'
import { Button } from '../../../ui/Button'
import { CreatureSprite } from '../../../ui/CreatureSprite'
import { pressed } from '../../../ui/feel'
import { Icon } from '../../../ui/Icon'
import { Modal } from '../../../ui/Modal'
import { EmptyState, ErrorAlert, Skeleton } from '../../../ui/states'
import { bestOf, candidatesFor, teacherOf } from '../candidates'
import { copiesThatHelp, learn, paceOf, roomFor } from '../experience'
import { CrewPicker } from '../parts/CrewPicker'
import { Learned } from '../parts/Learned'
import { useWholeCrew } from '../useHousehold'
import { ceilingWords, EXCUSES, levelWords, nothingToLearn } from '../words'
import { useBooks } from './useBooks'
import '../sheets.css'

// Once the page lies flat
const READS = 380

type Shelf = MillView['books']
interface Props {
  // Left out, the reader is asked who should listen
  creature?: CreatureView
  onClose: () => void
}

// Read to somebody, and see beforehand what stays with it
export function ReadDialog({ creature, onClose }: Props) {
  const { books, owned } = useBooks()
  usePart('mill')
  const { crew, isLoading } = useWholeCrew()
  const [asked, setAsked] = useState<string | null>(creature?.id ?? null)
  // The last book still wants to be heard out
  const [begun, setBegun] = useState(false)
  const candidates = useMemo(() => candidatesFor('wheel', { crew, team: [], busy: new Map(crew.filter(({ awayUntil }) => awayUntil).map(({ id }) => [id, EXCUSES.mill])) }), [crew])
  const listener = crew.find(({ id }) => id === asked) ?? creature ?? bestOf(candidates)?.creature ?? null
  const title = creature ? `Read to ${creature.species.name}` : 'Read to somebody'
  return (
    <Modal title={title} onClose={onClose} width={creature ? 'normal' : 'wide'} testId="mill-read">
      {!books || isLoading ? <Skeleton height={160} count={2} /> : owned === 0 && !begun ? (
        <EmptyState title="The shelf is empty"><p>Pages turn up on errands, on the shores beyond the reeds, and wherever something large fell asleep.</p></EmptyState>
      ) : (
        <div className="mill-read" data-picks={!creature || undefined}>
          {listener ? <Reading key={listener.id} listener={listener} teacher={teacherOf(crew, listener.id)} books={books} onBegin={() => { setAsked(listener.id); setBegun(true) }} onClose={onClose} /> : <p className="mill-hint">Nobody at home has anything left to learn from a book.</p>}
          {!creature && <CrewPicker label="Who listens" candidates={candidates} chosen={listener?.id ?? null} onChoose={(id) => { pressed(); setAsked(id) }} />}
        </div>
      )}
    </Modal>
  )
}

interface ReadingProps {
  listener: CreatureView
  teacher: CreatureView | null
  books: Shelf
  // It stays the listener, whoever gains most afterwards
  onBegin: () => void
  onClose: () => void
}

function Reading({ listener, teacher, books, onBegin, onClose }: ReadingProps) {
  const [read, reading] = useReadBookMutation()
  const [heard, setHeard] = useState<ReadResult | null>(null)
  const [asked, setAsked] = useState<Book | null>(null)
  const [wanted, setWanted] = useState(1)
  const sounds = useOwnSounds()
  const ceiling = teacher?.level ?? 0
  const room = roomFor(listener, ceiling)
  const worthOf = ({ exp }: Shelf[number]) => exp * paceOf(listener)
  const mostOf = (book: Shelf[number]) => Math.min(book.owned, copiesThatHelp(book.id, worthOf(book), room))
  const book = books.find(({ id }) => id === asked) ?? books.find((one) => mostOf(one) > 0)
  const most = book ? mostOf(book) : 0
  const count = Math.min(wanted, most)
  const lesson = book && learn(listener, ceiling, worthOf(book) * count)

  async function begin() {
    if (!book || !count) return
    onBegin()
    const answer = await read({ id: listener.id, book: book.id, count })
    if (answer.error) return
    sounds.cut()
    sounds.play('pageDamp')
    sounds.play('murmur', { delay: READS })
    setHeard(answer.data)
    setWanted(1)
  }

  const { species: { sprite, name } } = listener
  return (
    <section className="mill-reading" aria-label={name}>
      <div className="mill-listener">
        <CreatureSprite sprite={sprite} view="front" className="mill-figure" {...whoIs(listener)} react={heard && { kind: heard.creature.level > heard.levelBefore ? 'levelUp' : 'talked', key: heard.expGained + heard.creature.exp }} />
        {heard ? (
          <div className="mill-heard" data-testid="mill-heard">
            <p className="mill-line">{heard.text}</p>
            <Learned key={`${heard.creature.level}-${heard.creature.exp}`} creature={heard.creature} levelBefore={heard.levelBefore} gained={heard.expGained} />
          </div>
        ) : (
          <div className="mill-heard">
            <p><strong>{name}</strong> <span className="num">Lv.{listener.level}</span></p>
            {room === 0 ? <p data-testid="mill-knows">{nothingToLearn(listener, teacher)} The rest is learned outside.</p> : lesson && count > 0 ? (
              <p className="mill-preview" aria-live="polite" data-testid="mill-preview"><strong>+{lesson.gained} experience</strong>, {levelWords(listener.level, lesson.level)}</p>
            ) : <p>That one is too long. It would nod off before the end.</p>}
            {lesson?.capped && count > 0 && room > 0 && <p className="mill-hint">{ceilingWords(listener, teacher, lesson.level)}</p>}
          </div>
        )}
      </div>
      <Books books={books} value={book?.id ?? null} mostOf={mostOf} onChange={(id) => { setAsked(id); setWanted(1) }} />
      {book && most > 1 && <Copies count={count} most={most} name={book.name} onChange={setWanted} />}
      <ErrorAlert error={reading.error} />
      <div className="mill-actions">
        {heard && <Button tone="orange" onClick={onClose} data-testid="mill-read-done">Close the book</Button>}
        <Button weight="primary" disabled={!count || reading.isLoading} onClick={() => void begin()} data-focus-first data-testid="mill-read-aloud">
          {reading.isLoading ? 'Once upon a time...' : heard ? 'Read on' : 'Read aloud'}
        </Button>
      </div>
    </section>
  )
}

interface BooksProps { books: Shelf; value: Book | null; mostOf: (book: Shelf[number]) => number; onChange: (id: Book) => void }

function Books({ books, value, mostOf, onChange }: BooksProps) {
  const name = useId()
  return (
    <fieldset className="mill-books">
      <legend className="sr-only">Which book</legend>
      {books.map((book) => {
        const { id, name: title, text, exp, owned } = book
        const long = owned > 0 && mostOf(book) === 0
        return (
          <label key={id} className="slot" data-on={id === value} data-shut={!owned || undefined}>
            <input type="radio" name={name} className="sr-only" checked={id === value} disabled={!owned} onChange={() => { pressed(); onChange(id) }} data-testid={`mill-book-${id}`} />
            <Icon src={resourceIcon(id)} size={48} />
            <strong>{title}</strong>
            <small>{long ? 'Too long for it now' : owned ? `${exp} experience` : text}</small>
            <span className="mill-owned num">{owned}<span className="sr-only"> on the shelf</span></span>
          </label>
        )
      })}
    </fieldset>
  )
}

interface CopiesProps { count: number; most: number; name: string; onChange: (count: number) => void }

// Never more than still help
function Copies({ count, most, name, onChange }: CopiesProps) {
  return (
    <div className="mill-copies" role="group" aria-label="How many">
      <Button className="btn-icon" disabled={count <= 1} aria-label="One less" onClick={() => onChange(count - 1)} data-testid="mill-less"><Icon src={uiIcon('minus')} /></Button>
      <output className="num" aria-live="polite">{count} to read<span className="sr-only">: {name}</span></output>
      <Button className="btn-icon" disabled={count >= most} aria-label="One more" onClick={() => onChange(count + 1)} data-testid="mill-more"><Icon src={uiIcon('plus')} /></Button>
      <Button size="small" disabled={count >= most} onClick={() => onChange(most)} data-testid="mill-most">All that help: {most}</Button>
    </div>
  )
}
