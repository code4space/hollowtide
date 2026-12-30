import type { Form, SLEEPER_FORMS, SoundName } from '../../../../audio/names'

export const DEFEAT_STYLES = [
  'dissolve', 'burnOut', 'wilt', 'blowAway', 'crumble', 'shortOut', 'shatter', 'melt', 'fade', 'lightOut', 'deflate', 'topple', 'curlUp', 'unravel',
] as const
export type DefeatStyle = (typeof DEFEAT_STYLES)[number]

// What a body is made of decides how it goes
const BY_FORM: Record<Exclude<Form, (typeof SLEEPER_FORMS)[number]>, DefeatStyle> = {
  brinepup: 'curlUp', brinehelm: 'curlUp', maelshield: 'curlUp', buccanotter: 'topple', dewmote: 'dissolve', medusong: 'dissolve', strandelope: 'dissolve',
  cupidkodok: 'lightOut', tboy: 'topple', buoyant: 'topple',
  cinderkid: 'burnOut', slagbuck: 'burnOut', forgehorn: 'burnOut', blazehart: 'burnOut', kettlewren: 'deflate', samovulture: 'deflate', kilnadillo: 'curlUp',
  snuffox: 'lightOut', vixtinguish: 'lightOut',
  thimbloom: 'wilt', brambloom: 'wilt', hedgerow: 'wilt', briarmour: 'wilt', sporrow: 'blowAway', toadstork: 'blowAway', mangrave: 'wilt', trumpetal: 'wilt',
  elephanfare: 'wilt', glasshush: 'shatter',
  kitelet: 'blowAway', gustray: 'blowAway', stormanta: 'blowAway', auroray: 'unravel', cumulamb: 'dissolve', nimbaram: 'dissolve', bellowhale: 'deflate',
  nyaminyut: 'deflate', nyumbra: 'fade', nyamelody: 'unravel', parasquall: 'blowAway', krakenopy: 'blowAway',
  cairnlet: 'crumble', cairnox: 'crumble', dolmenace: 'crumble', mosshenge: 'crumble', quarrat: 'topple', cragnaw: 'topple', amethowl: 'shatter', tumbleslate: 'curlUp',
  hopfuse: 'shortOut', jackafuse: 'shortOut', thunderjack: 'shortOut', shortfuse: 'burnOut', filabee: 'lightOut', regalamp: 'lightOut', coilossus: 'shortOut',
  fizzard: 'deflate', finalizard: 'burnOut',
  erminkle: 'shatter', erminence: 'shatter', rimeregent: 'shatter', stoatiletto: 'fade', yaklet: 'topple', shiveryak: 'topple', borealynx: 'unravel',
  floeling: 'melt', floemperor: 'melt',
  nudibrat: 'melt', nudibrute: 'melt', nudibaron: 'melt', nudibastion: 'crumble', tonicat: 'melt', apothecat: 'melt', bogre: 'melt', threadle: 'unravel', loominous: 'unravel',
  mopewing: 'blowAway', dolemoth: 'blowAway', requimoth: 'blowAway', lullamoth: 'fade', lurelet: 'lightOut', anglurk: 'lightOut', hollowulf: 'fade',
  lampinch: 'lightOut', lampincer: 'lightOut', pharoclaw: 'lightOut', wreckluse: 'curlUp', prismite: 'shatter', prismantis: 'shatter', halcyora: 'burnOut',
  inkeeper: 'curlUp', insomnolotl: 'lightOut', pufferglass: 'deflate', reelectric: 'unravel', tortock: 'curlUp',
  crumbino: 'deflate', breadnought: 'crumble', capybarrow: 'topple', hibernaut: 'curlUp', astrolabrador: 'lightOut', dragonflute: 'blowAway',
  chimlet: 'curlUp', fumigator: 'burnOut', stingalong: 'curlUp', scorpylon: 'shortOut', egretful: 'dissolve', monocalf: 'topple', telescopard: 'lightOut',
  tollgrim: 'crumble', murkmother: 'melt', slagmaw: 'burnOut', vanegloria: 'blowAway', thalassar: 'dissolve',
  aspicle: 'unravel', cobrrra: 'shatter', chinchillow: 'deflate', eiderdowager: 'lightOut', waddlet: 'topple', mallardroit: 'blowAway', jouley: 'shortOut', wombattery: 'crumble',
}

export const defeatOf = (form: string): DefeatStyle => (BY_FORM as Partial<Record<string, DefeatStyle>>)[form] ?? 'topple'
export const defeatSound = (style: DefeatStyle) => `defeat${style.charAt(0).toUpperCase()}${style.slice(1)}` as SoundName

// Seconds until it lies still
export const DEFEAT_TIME: Record<DefeatStyle, number> = {
  dissolve: 0.95, burnOut: 1.1, wilt: 1.15, blowAway: 1.1, crumble: 0.95, shortOut: 0.9, shatter: 1, melt: 1.15, fade: 1.15, lightOut: 1.2, deflate: 1.15, topple: 0.85, curlUp: 0.95, unravel: 1.1,
}
// Wardens take their time
export const GREAT_FALL = 1.7
export const fallTime = (style: DefeatStyle, great = false) => DEFEAT_TIME[style] * (great ? GREAT_FALL : 1)
