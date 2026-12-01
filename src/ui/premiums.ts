import type { Premium } from '../engine/types'

/** The bonus squares and what they do, for the legend dialog. */
export const LEGEND: ReadonlyArray<readonly [Premium, string]> = [
  ['DL', 'אות ×2 (על במה מחוץ לגבול)'],
  ['TL', 'אות ×3'],
  ['DW', 'מילה ×2'],
  ['TW', 'מילה ×3'],
  ['GEM', 'לוקח את הקופה'],
  ['START', 'כוכבי הפתיחה במרכז (מילה ×2)'],
]

/** Tooltip text for each bonus square icon on the board: what it is and what it does. */
export const PREMIUM_TIPS: Readonly<Record<Premium, string>> = {
  DL: 'דובדבן · אות ×2 (רק לאות חדשה)',
  TL: 'ענבים · אות ×3 (רק לאות חדשה)',
  DW: 'תפוח · מילה ×2',
  TW: 'אבטיח · מילה ×3',
  GEM: 'יהלום · מי שמניח עליו אות לוקח את כל הקופה!',
  START: 'כוכב פתיחה · המילה הראשונה עוברת כאן (מילה ×2)',
}
