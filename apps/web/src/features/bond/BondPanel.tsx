import { useState } from 'react'
import type { CareAct, CompanionView, CreatureView, Treat } from '@hollowtide/contracts'
import { useFinishErrandMutation, useGetCompanionQuery, useGetCoveQuery, useWatchSceneMutation } from '../../api/endpoints'
import { moodIcon, natureIcon } from '../../lib/art'
import { CARE_ACTS, NATURE_NAMES } from '../../lib/game'
import { Icon } from '../../ui/Icon'
import { ErrorAlert, QueryState, Skeleton } from '../../ui/states'
import { Affinity } from './Affinity'
import { Bubble } from './Bubble'
import { CareAnswerNotes } from './CareAnswerNotes'
import { CareBar } from './CareBar'
import { Countdown } from './Countdown'
import { Errand } from './Errand'
import { FoundOut } from './FoundOut'
import { Ladder } from './Ladder'
import { RankUp } from './RankUp'
import { ScenePlayer } from './ScenePlayer'
import { Scenes } from './Scenes'
import { TreatPicker } from './TreatPicker'
import { treatFor, useCare, type CareEvents } from './useCare'
import { useFeature } from './useFeature'
import { useNewDay } from './useNewDay'
import { Wardrobe } from './Wardrobe'
import { WishList } from './WishList'
import './bond.css'

// These come with the wishes
const LATER: readonly CareAct[] = ['gift', 'practise']

function Together({ companion, onReact }: { companion: CompanionView } & CareEvents) {
  const { creature, nature, moodText, says, tastes, wishes, wishesEndAt, ladder, scenes, errand } = companion
  const { species, bond } = creature
  const wishing = useFeature('bonds')
  const tide = useGetCoveQuery(undefined, { skip: !useFeature('tides') }).data?.tide
  const care = useCare(creature.id, { onReact })
  const [finish, finishing] = useFinishErrandMutation()
  const [watch, watching] = useWatchSceneMutation()
  const [picking, setPicking] = useState<'feed' | 'gift' | null>(null)
  const [sceneId, setSceneId] = useState<string | null>(null)
  const scene = scenes.find(({ id }) => id === sceneId)

  function ask(act: CareAct) {
    if (care.doing) return
    const treat = treatFor(act)
    if (treat) setPicking(treat)
    else void care.doAct(act)
  }
  function give(treat: Treat) {
    setPicking(null)
    if (picking) void care.doAct(picking, treat)
  }
  async function grow(asked: Promise<{ data?: CompanionView }>) {
    const { data } = await asked
    if (data && care.celebrate(data, bond.affinity)) onReact?.(['levelUp'])
  }

  return (
    <div className="bond-page" data-testid="bond-page">
      <Affinity bond={bond} ladder={ladder} />

      <section aria-labelledby="bond-today">
        <h2 id="bond-today" className="bond-title">
          Today
          <span className="bond-mood" data-testid="bond-mood"><Icon src={moodIcon(bond.mood)} /> {moodText}</span>
        </h2>
        <Bubble species={species} text={care.answer?.text ?? says} busy={care.doing !== null}>
          {care.answer && <CareAnswerNotes answer={care.answer} tastes={tastes} />}
        </Bubble>
        <CareBar
          acts={CARE_ACTS.filter((act) => wishing || !LATER.includes(act))}
          onAct={ask}
          doing={care.doing}
          done={companion.spent}
          wishes={wishes}
          tastes={tastes}
          favours={tide?.favours}
        />
        <ErrorAlert error={care.error} />
        <p className="muted">Each of these counts once a day. After that it is just nice.</p>
      </section>

      {wishing && wishes.length > 0 && (
        <section aria-labelledby="bond-wishing">
          <h2 id="bond-wishing" className="bond-title">What it wishes for <Countdown endsAt={wishesEndAt} /></h2>
          <WishList wishes={wishes} onAct={ask} busy={care.doing !== null} />
        </section>
      )}

      {(errand || scenes.some(({ lines }) => lines)) && (
        <section aria-labelledby="bond-between" className="bond-between">
          <h2 id="bond-between" className="bond-title">Between the two of you</h2>
          {errand && <Errand errand={errand} busy={finishing.isLoading} error={finishing.error} onFinish={() => void grow(finish({ id: creature.id }))} />}
          <Scenes scenes={scenes} ladder={ladder} onWatch={setSceneId} />
        </section>
      )}

      {ladder.some(({ reached, gifts }) => reached && gifts.some(({ kind }) => kind === 'accessory')) && (
        <section aria-labelledby="bond-looks">
          <h2 id="bond-looks" className="bond-title">What it may wear</h2>
          <Wardrobe creature={creature} ladder={ladder} />
        </section>
      )}

      <section aria-labelledby="bond-known">
        <h2 id="bond-known" className="bond-title">What you know about it</h2>
        <div className="bond-nature" data-testid="bond-nature">
          <Icon src={natureIcon(bond.nature)} size={48} />
          <div>
            <h3>{NATURE_NAMES[bond.nature]}</h3>
            <p>{nature.text}</p>
            <p className="muted"><b>On expeditions.</b> {nature.knack}</p>
          </div>
        </div>
        <FoundOut tastes={tastes} wishing={wishing} />
      </section>

      <section aria-labelledby="bond-ladder">
        <h2 id="bond-ladder" className="bond-title">How close it can get</h2>
        <Ladder ladder={ladder} rank={bond.rank} />
      </section>

      {picking && <TreatPicker act={picking} favourite={picking === 'feed' ? tastes.food : tastes.gift} onPick={give} onClose={() => setPicking(null)} />}
      {scene?.lines && (
        <ScenePlayer
          key={scene.id}
          scene={scene}
          species={species}
          error={watching.error}
          onSeen={() => void grow(watch({ id: creature.id, sceneId: scene.id }))}
          onClose={() => {
            setSceneId(null)
            watching.reset()
          }}
        />
      )}
      {care.rankUp && !scene && <RankUp news={care.rankUp} waiting={care.waiting} onNext={care.nextRank} onSkip={care.skipRanks} />}
    </div>
  )
}

export function BondPanel({ creature, ...events }: { creature: CreatureView } & CareEvents) {
  const companion = useGetCompanionQuery(creature.id)
  useNewDay(companion.data?.wishesEndAt ?? '', companion.refetch)
  return (
    <QueryState query={companion} skeleton={<Skeleton height={140} count={3} />}>
      {(data) => <Together companion={data} {...events} />}
    </QueryState>
  )
}
