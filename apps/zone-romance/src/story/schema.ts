/** Frozen story schema — do not rename fields after W2. Optional fields only. */

export type NodeType = 'say' | 'choice' | 'setFlag' | 'jump' | 'branch' | 'end'

export type DepthTier = 'ship1_deep' | 'deferred_deep' | 'ensemble_only'

export type PlayerGender = 'm' | 'f' | 'n'

export interface Effect {
  setFlag?: Record<string, boolean | number | string>
  addAffection?: Record<string, number>
  /** Romance effects toward GoodGameIsGood MUST be rejected by engine + CI */
  romanceToward?: string
}

export interface SayNode {
  id: string
  type: 'say'
  speaker?: string
  text: string
  bg?: string
  bgm?: string
  next: string
}

export interface ChoiceOption {
  text: string
  next: string
  effects?: Effect
  requireFlags?: Record<string, boolean | number | string>
  /** Optional UI hint when option is locked */
  lockHint?: string
}

export interface ChoiceNode {
  id: string
  type: 'choice'
  speaker?: string
  text?: string
  bg?: string
  options: ChoiceOption[]
}

export interface SetFlagNode {
  id: string
  type: 'setFlag'
  effects: Effect
  next: string
}

export interface JumpNode {
  id: string
  type: 'jump'
  next: string
}

export interface BranchCase {
  /** All entries must match state.flags exactly */
  when?: Record<string, boolean | number | string>
  /**
   * Special: match when the named flag equals the cast id with lowest affection
   * among romance-eligible ids (deterministic alpha tie-break).
   * Value is the flag key that will be compared, OR the literal cast id to match
   * against lowestAffectionCast result when whenLowest is true.
   */
  whenLowest?: string
  next: string
}

export interface BranchNode {
  id: string
  type: 'branch'
  cases: BranchCase[]
  else: string
}

export interface EndNode {
  id: string
  type: 'end'
  endingId?: string
  text: string
  bg?: string
}

export type StoryNode = SayNode | ChoiceNode | SetFlagNode | JumpNode | BranchNode | EndNode

export interface Chapter {
  id: string
  title: string
  start: string
  nodes: StoryNode[]
}

export interface CastCharacter {
  id: string
  displayName: string
  skinUsername: string
  romanceEligible: boolean
  depthTier: DepthTier
  unlockWave?: string
  role: string
  note?: string
  /** Hex color for local portrait fallback */
  accentColor?: string
  /** Recurring personality patterns from Discord (not one-off gags) */
  traits?: string[]
  motive?: string
  voice?: string
}

export interface CastFile {
  version: number
  ship1DeepMax: number
  ship1DeepEndingIds: string[]
  characters: CastCharacter[]
}

export const GOOD_ID = 'GoodGameIsGood'
export const SAVE_VERSION = 2
export const SAVE_KEY = 'zone-romance-save-v1'

/** Minimum affection to unlock a romance ending (calibrated post-rewrite). */
export const ROUTE_THRESHOLD = 8
