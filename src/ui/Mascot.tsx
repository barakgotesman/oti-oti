import type { ReactNode } from 'react'

/** How the cat feels: changes its eyes, mouth and extras (a raised paw, sparkles, sweat, steam). */
export type MascotMood = 'happy' | 'cheer' | 'thinking' | 'sad' | 'wink' | 'amazed' | 'scared' | 'angry'

interface MascotProps {
  mood?: MascotMood
  /** Rendered height in pixels; the width follows the artwork's proportions. */
  size?: number
  /** `head` shows only the hat and face (for avatars and the logo); `full` adds the collar, suit and tail. */
  crop?: 'head' | 'full'
  className?: string
  /** Accessible name; omit for purely decorative use. */
  title?: string
}

const INK = '#2a1a08'
const FUR = '#f0a040'
const FUR_LIGHT = '#ffc27a'
const FUR_DARK = '#c97a1e'
const MUZZLE = '#ffe9c7'
const RED = '#d82020'
const RED_DARK = '#9c1212'
const GOLD = '#ffc83d'
const GOLD_DARK = '#d9a21b'
const BLUE = '#2f6fd0'
const BLUE_DARK = '#1f4c9a'
const PINK = '#ff7a95'
const IRIS = '#8fd14f'
const IRIS_DARK = '#4c9a24'

/** Draws its children as-is and again mirrored around the vertical centre line (x = 60). */
function Symmetric({ children }: { children: ReactNode }) {
  return (
    <>
      <g>{children}</g>
      <g transform="translate(120 0) scale(-1 1)">{children}</g>
    </>
  )
}

/** A jingle bell on a hat tip, with a slit, a hole and a glint. */
function Bell({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={5.6} fill={GOLD} stroke={INK} strokeWidth={2} />
      <path d={`M${x - 4.6} ${y + 1.2} Q${x} ${y + 3.4} ${x + 4.6} ${y + 1.2}`} fill="none" stroke={GOLD_DARK} strokeWidth={1.6} />
      <path d={`M${x - 3} ${y + 0.6} H${x + 3}`} stroke={INK} strokeWidth={1.2} />
      <circle cx={x} cy={y + 3.3} r={0.9} fill={INK} />
      <circle cx={x - 2} cy={y - 2.2} r={1.5} fill="#fff7c2" />
    </g>
  )
}

/** One eye (the left one is at x = 46, the right at x = 74) for the open-eyed moods. */
function OpenEye({ x, look = { dx: 0, dy: 0 } }: { x: number; look?: { dx: number; dy: number } }) {
  const outer = x < 60 ? -1 : 1 // which side is the outer corner
  return (
    <g>
      <ellipse cx={x} cy={80} rx={8.6} ry={9.6} fill="#fff" stroke={INK} strokeWidth={2.2} />
      <ellipse cx={x + 1 + look.dx} cy={81 + look.dy} rx={6.4} ry={7.8} fill={IRIS} />
      <ellipse cx={x + 1 + look.dx} cy={85 + look.dy} rx={6.2} ry={3.8} fill={IRIS_DARK} opacity={0.55} />
      <ellipse cx={x + 1 + look.dx} cy={81 + look.dy} rx={2.3} ry={6.3} fill={INK} />
      <circle cx={x + 3.4 + look.dx} cy={77.6 + look.dy} r={1.9} fill="#fff" />
      <circle cx={x - 1.6 + look.dx} cy={85.4 + look.dy} r={0.9} fill="#fff" />
      <path d={`M${x - 9} 76.5 Q${x} 68.5 ${x + 9} 76.5`} fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
      <path d={`M${x + outer * 8.4} 75.5 L${x + outer * 12} 72.2 M${x + outer * 9} 78 L${x + outer * 13} 76.6`} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  )
}

/**
 * A wide-open eye for the startled moods: amazed has a small round pupil and raised brows, scared has a
 * pinpoint pupil and brows whose inner ends are high and tense.
 */
function WideEye({ x, scared }: { x: number; scared: boolean }) {
  const flip = x < 60 ? 1 : -1
  return (
    <g>
      <ellipse cx={x} cy={80} rx={9.8} ry={11.4} fill="#fff" stroke={INK} strokeWidth={2.2} />
      {scared ? (
        <ellipse cx={x + 1} cy={81} rx={1.7} ry={2.3} fill={INK} />
      ) : (
        <>
          <ellipse cx={x} cy={80.5} rx={5.2} ry={6.2} fill={IRIS} />
          <ellipse cx={x} cy={80.5} rx={2.8} ry={3.8} fill={INK} />
          <circle cx={x + 2.4} cy={77.6} r={2} fill="#fff" />
        </>
      )}
      {scared ? (
        <path d={`M${x - 9 * flip} 68.5 L${x + 8 * flip} 61.5`} stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
      ) : (
        <path d={`M${x - 9.5} 70 Q${x} 59.5 ${x + 9.5} 70`} fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
      )}
    </g>
  )
}

/** A glaring eye: a lid slants down toward the nose over the white, with a heavy brow line on top. */
function AngryEye({ x }: { x: number }) {
  const flip = x < 60 ? 1 : -1 // +1 when the nose side is at +x
  return (
    <g>
      <ellipse cx={x} cy={81} rx={8.6} ry={9.2} fill="#fff" stroke={INK} strokeWidth={2.2} />
      <ellipse cx={x + flip * 1.5} cy={83.5} rx={5.2} ry={6} fill={IRIS} />
      <ellipse cx={x + flip * 1.5} cy={83.5} rx={2.1} ry={5} fill={INK} />
      <circle cx={x + flip * 3} cy={81.5} r={1.4} fill="#fff" />
      <path d={`M${x - 10 * flip} 67 L${x + 10 * flip} 67 L${x + 10 * flip} 82 L${x - 10 * flip} 72 Z`} fill={FUR} />
      <path d={`M${x - 11 * flip} 70 L${x + 10 * flip} 80.5`} stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
    </g>
  )
}

/** A closed, smiling eye (an upturned arc) with a lash. */
function HappyEye({ x }: { x: number }) {
  const outer = x < 60 ? -1 : 1
  return (
    <g>
      <path d={`M${x - 8.6} 83 Q${x} 70.5 ${x + 8.6} 83`} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
      <path d={`M${x + outer * 8} 78 L${x + outer * 12} 75.4`} stroke={INK} strokeWidth={1.5} strokeLinecap="round" />
    </g>
  )
}

/** A droopy sad eye with a brow whose inner end is high. */
function SadEye({ x }: { x: number }) {
  const flip = x < 60 ? 1 : -1
  return (
    <g>
      <ellipse cx={x} cy={82.4} rx={8.2} ry={8.4} fill="#fff" stroke={INK} strokeWidth={2.2} />
      <ellipse cx={x} cy={84.6} rx={5.6} ry={6.4} fill={IRIS} />
      <ellipse cx={x} cy={85} rx={2.1} ry={5.2} fill={INK} />
      <circle cx={x + 1.8} cy={82.6} r={1.6} fill="#fff" />
      <path d={`M${x - 8.6} 78 Q${x} 74 ${x + 8.6} 78`} fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
      {/* Inner end of the brow is the high one: that is what reads as sad rather than angry. */}
      <path d={`M${x - 9 * flip} 73.5 L${x + 8 * flip} 66.5`} stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
    </g>
  )
}

/** The two eyes for a mood. */
function Eyes({ mood }: { mood: MascotMood }): ReactNode {
  switch (mood) {
    case 'cheer':
      return (
        <>
          <HappyEye x={46} />
          <HappyEye x={74} />
        </>
      )
    case 'amazed':
    case 'scared':
      return (
        <>
          <WideEye x={46} scared={mood === 'scared'} />
          <WideEye x={74} scared={mood === 'scared'} />
        </>
      )
    case 'angry':
      return (
        <>
          <AngryEye x={46} />
          <AngryEye x={74} />
        </>
      )
    case 'thinking':
      return (
        <>
          <OpenEye x={46} look={{ dx: -2.2, dy: -3 }} />
          <OpenEye x={74} look={{ dx: -2.2, dy: -3 }} />
        </>
      )
    case 'sad':
      return (
        <>
          <SadEye x={46} />
          <SadEye x={74} />
        </>
      )
    case 'wink':
      return (
        <>
          <OpenEye x={46} />
          <HappyEye x={74} />
        </>
      )
    default:
      return (
        <>
          <OpenEye x={46} />
          <OpenEye x={74} />
        </>
      )
  }
}

/** Nose, mouth, chin and whiskers for a mood, hanging from the nose at (60, 95). */
function MuzzleDetails({ mood }: { mood: MascotMood }): ReactNode {
  let mouth: ReactNode
  switch (mood) {
    case 'cheer':
      mouth = (
        <g>
          <path d="M49 98 Q60 114 71 98 Z" fill="#8a1c2c" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M54 106 Q60 111 66 106 Q60 102 54 106 Z" fill={PINK} />
          <path d="M53 98.5 L55 102 L57 98.5 M63 98.5 L65 102 L67 98.5" fill="#fff" stroke={INK} strokeWidth={1} />
        </g>
      )
      break
    case 'sad':
      mouth = <path d="M60 97 V99.5 M51 107 Q60 98 69 107" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      break
    case 'amazed':
      mouth = <ellipse cx={60} cy={104} rx={4.4} ry={5.6} fill="#8a1c2c" stroke={INK} strokeWidth={2.2} />
      break
    case 'scared':
      mouth = (
        <g strokeLinejoin="round">
          <path d="M49 101 Q60 98 71 101 Q69 111 60 112 Q51 111 49 101 Z" fill="#8a1c2c" stroke={INK} strokeWidth={2.2} />
          <path d="M51.5 100.6 l2.6 3.4 l2.6 -3.4 l2.6 3.4 l2.6 -3.4 l2.6 3.4 l2.6 -3.4 l2.6 3.4" fill="#fff" stroke={INK} strokeWidth={1} />
        </g>
      )
      break
    case 'angry':
      mouth = (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M49 102 Q60 98 71 102 L70 108 Q60 112 50 108 Z" fill="#fff" stroke={INK} strokeWidth={2.2} />
          <path d="M54 100.4 V109.6 M60 100 V111 M66 100.4 V109.6 M50.5 105.2 Q60 108.4 69.5 105.2" fill="none" stroke={INK} strokeWidth={1.2} />
        </g>
      )
      break
    case 'thinking':
      mouth = <path d="M60 97 V99.5 M54 103 H66" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      break
    default:
      mouth = (
        <g fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 95.5 V99.5 M60 99.5 Q54 106 48.5 99.5 M60 99.5 Q66 106 71.5 99.5" />
          <path d="M57 106.5 Q60 108.5 63 106.5" strokeWidth={1.6} />
        </g>
      )
  }
  return (
    <>
      <path d="M55.5 90 H64.5 L60 95.6 Z" fill={PINK} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M58 91.6 H60.6" stroke="#fff" strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />
      {mouth}
      <Symmetric>
        <circle cx={51} cy={95.6} r={0.9} fill={INK} />
        <circle cx={48.6} cy={98.4} r={0.9} fill={INK} />
        <circle cx={52.6} cy={99} r={0.9} fill={INK} />
        <path d="M40 94.5 L15 89 M40 98.5 L14 99.5 M41 102.5 L19 109" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        <circle cx={37} cy={97.5} r={4.6} fill={PINK} opacity={0.32} />
      </Symmetric>
    </>
  )
}

/** The striped tail curling up behind the body (full figure only). */
function Tail() {
  const d = 'M30 144 Q2 140 6 112 Q8 98 22 98'
  return (
    <g strokeLinecap="round" fill="none">
      <path d={d} stroke={INK} strokeWidth={14} />
      <path d={d} stroke={FUR} strokeWidth={10} />
      <path d="M8.6 124 L15 126 M7 114 L14 115 M10.5 104 L16 107" stroke={FUR_DARK} strokeWidth={3.2} />
      <path d="M22 98 L25 98" stroke={FUR_DARK} strokeWidth={10} />
    </g>
  )
}

/** Harlequin suit, ruffled collar, bell pendant and pompoms. */
function Suit() {
  return (
    <g>
      <path d="M26 150 Q27 119 60 113 Q93 119 94 150 Z" fill={RED} stroke={INK} strokeWidth={2.4} />
      <path d="M80 119 Q92 125 94 150 L85 150 Q85 130 76 119 Z" fill={RED_DARK} opacity={0.55} />
      <path d="M60 121 L75 136 L60 150 L45 136 Z" fill={GOLD} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M60 121 L75 136 L67 143 L60 135 Z" fill={GOLD_DARK} opacity={0.5} />
      <path d="M36 131 L46 141 L38 150 L29 141 Z" fill={BLUE} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M84 131 L94 141 L86 150 L77 141 Z" fill={BLUE} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M36 131 L41 136 L33 144 L29 141 Z" fill={BLUE_DARK} opacity={0.5} />
      <circle cx={60} cy={132} r={2.6} fill="#fff" stroke={INK} strokeWidth={1.3} />
      <circle cx={60} cy={142} r={2.6} fill="#fff" stroke={INK} strokeWidth={1.3} />
      {/* Collar: a shadowed back ruffle and a bright front one. */}
      <path d="M24 110 L29 124 L37 112 L45 127 L53 115 L60 129 L67 115 L75 127 L83 112 L91 124 L96 110 Z" fill="#dcdcec" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M30 111 L36 124 L44 114 L52 127 L60 114 L68 127 L76 114 L84 124 L90 111 Z" fill="#fff" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
      <path d="M44 114 L50 119 M60 114 L60 121 M76 114 L70 119" stroke="#c8c8dc" strokeWidth={1.4} strokeLinecap="round" />
      <Bell x={60} y={126} />
    </g>
  )
}

/** The raised, waving paw of the cheering cat, with a ruffled cuff. */
function WavingPaw() {
  return (
    <g>
      <path d="M88 138 Q108 128 109 104" fill="none" stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <path d="M88 138 Q108 128 109 104" fill="none" stroke={RED} strokeWidth={10} strokeLinecap="round" />
      <path d="M97 133 Q104 128 105 121" fill="none" stroke={GOLD} strokeWidth={3} strokeLinecap="round" strokeDasharray="1 5" />
      <ellipse cx={109} cy={100} rx={7.6} ry={3.6} fill="#fff" stroke={INK} strokeWidth={1.8} />
      <circle cx={109} cy={93} r={8.4} fill={FUR} stroke={INK} strokeWidth={2.2} />
      <path d="M104.6 90 V94.4 M109 88 V93 M113.4 90 V94.4" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      <ellipse cx={109} cy={97} rx={3} ry={2.2} fill={PINK} />
    </g>
  )
}

/** Cheek fur tufts that stick out past the head outline (drawn behind the head). */
function CheekTufts() {
  return (
    <Symmetric>
      <path d="M26 79 L12 82 L22 87 L10 92 L22 94 L14 101 L27 98 Z" fill={FUR} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <path d="M22 87 L16 86 M22 94 L15 95" stroke={FUR_DARK} strokeWidth={1.6} strokeLinecap="round" />
    </Symmetric>
  )
}

/** Tabby stripes, brow patches and highlights on the face. */
function FaceMarkings() {
  return (
    <>
      <ellipse cx={60} cy={96.5} rx={19.5} ry={14.5} fill={MUZZLE} />
      <ellipse cx={60} cy={108} rx={10} ry={4.6} fill={MUZZLE} />
      <path d="M34 70 Q40 59 56 57" fill="none" stroke={FUR_LIGHT} strokeWidth={3.2} strokeLinecap="round" />
      <path d="M60 62 V71 M52 63 L54 71 M68 63 L66 71 M45 66 L49 72 M75 66 L71 72" stroke={FUR_DARK} strokeWidth={3} strokeLinecap="round" />
      <Symmetric>
        <path d="M23 76 L32 80 M22 84 L30 86 M24 92 L30 91" stroke={FUR_DARK} strokeWidth={2.6} strokeLinecap="round" />
        <ellipse cx={46} cy={70} rx={3.8} ry={2.2} fill={MUZZLE} opacity={0.9} />
      </Symmetric>
    </>
  )
}

/** The jester hat: three floppy shaded points with patterns and bells, over a stitched gold band. */
function Hat() {
  return (
    <g>
      {/* Shadow the hat casts on the forehead. */}
      <path d="M26 64 Q60 52 94 64 L94 70 Q60 58 26 70 Z" fill={INK} opacity={0.16} />
      {/* Left (red) point. */}
      <path d="M26 56 Q2 48 6 20 Q22 30 52 52 Z" fill={RED} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M26 56 Q8 50 8 30 Q22 38 42 52 Z" fill={RED_DARK} opacity={0.5} />
      <path d="M12 30 Q22 38 40 49" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.3} />
      <circle cx={13} cy={37} r={1.7} fill={GOLD} />
      <circle cx={21} cy={43} r={1.7} fill={GOLD} />
      <circle cx={30} cy={48} r={1.7} fill={GOLD} />
      {/* Right (blue) point, striped. */}
      <path d="M94 56 Q118 48 114 20 Q98 30 68 52 Z" fill={BLUE} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M94 56 Q112 50 112 30 Q98 38 78 52 Z" fill={BLUE_DARK} opacity={0.5} />
      <path d="M108 28 Q99 36 84 46 M111 36 Q101 43 90 51" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
      {/* Centre (gold) point. */}
      <path d="M42 54 Q50 26 60 10 Q70 26 78 54 Z" fill={GOLD} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M60 10 Q70 26 78 54 L67 54 Q65 30 60 10 Z" fill={GOLD_DARK} opacity={0.55} />
      <path d="M52 41 L60 29 L68 41 L60 53 Z" fill={RED} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M57 22 L60 18 L63 22 L60 26 Z" fill={BLUE} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <Bell x={6} y={19} />
      <Bell x={114} y={19} />
      <Bell x={60} y={8} />
      {/* Band with stitching and a row of diamonds. */}
      <path d="M24 58 Q60 46 96 58 L96 65 Q60 53 24 65 Z" fill={GOLD} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M26 60.5 Q60 49.5 94 60.5" fill="none" stroke={INK} strokeWidth={1} strokeDasharray="2.2 2.2" opacity={0.5} />
      {[34, 47, 60, 73, 86].map((x, i) => (
        <path key={x} d={`M${x} 58.5 l3 3 l-3 3 l-3 -3 Z`} fill={i % 2 ? BLUE : RED} stroke={INK} strokeWidth={1} />
      ))}
    </g>
  )
}

/** Cat ears poking out through the hat, with inner fluff. */
function Ears() {
  return (
    <Symmetric>
      <path d="M31 65 L24 38 L47 56 Z" fill={FUR} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M32 60 L28 46 L41 56 Z" fill={PINK} />
      <path d="M30 58 L33 53 M33.5 59 L36 55.5 M35 61 L38 58" stroke={MUZZLE} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M25.5 42 L31 49" stroke={FUR_DARK} strokeWidth={2.4} strokeLinecap="round" />
    </Symmetric>
  )
}

/**
 * The game's mascot: a tabby cat in a jester's hat. Pure SVG, so it scales crisply and can be dropped
 * anywhere (menu, loading screen, bot panel, dialogs). Every shape uses flat colours and a dark outline
 * to match the game's chunky retro look, and no element ids are used, so any number can share a page.
 */
export function Mascot({ mood = 'happy', size = 120, crop = 'full', className, title }: MascotProps) {
  const viewBox = crop === 'head' ? '0 2 120 118' : '0 0 120 150'
  const [, , w, h] = viewBox.split(' ').map(Number)
  return (
    <svg
      viewBox={viewBox}
      width={(size * w) / h}
      height={size}
      className={[className, `mascot--${mood}`].filter(Boolean).join(' ')}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      shapeRendering="geometricPrecision"
    >
      {title && <title>{title}</title>}

      {crop === 'full' && <Tail />}
      <Suit />
      {mood === 'cheer' && <WavingPaw />}

      {/* The head is its own group so a thinking cat can stretch its neck and lean while the body stays put. */}
      <g className="mascot__head">
        <CheekTufts />
        <ellipse cx={60} cy={84} rx={39} ry={32} fill={FUR} stroke={INK} strokeWidth={2.6} />
        <FaceMarkings />
        {/* An angry cat is flushed red under the hat. */}
        {mood === 'angry' && <ellipse cx={60} cy={84} rx={38} ry={31} fill={RED} opacity={0.24} />}

        <Hat />
        <Ears />

        <g className="mascot__eyes">
          <Eyes mood={mood} />
        </g>
        <MuzzleDetails mood={mood} />

        {mood === 'sad' && <path d="M39 89 Q35.5 97 39 102 Q42.5 97 39 89 Z" fill="#8fd3ff" stroke={INK} strokeWidth={1.3} />}
      </g>
      {mood === 'amazed' && (
        <g fill={GOLD} stroke={INK} strokeWidth={1} strokeLinejoin="round" className="mascot__sparkles">
          <path d="M13 50 L14.8 54.2 L19 56 L14.8 57.8 L13 62 L11.2 57.8 L7 56 L11.2 54.2 Z" />
          <path d="M107 46 L109 50.5 L113.5 52.5 L109 54.5 L107 59 L105 54.5 L100.5 52.5 L105 50.5 Z" />
          <path d="M100 30 L101.2 33 L104.2 34.2 L101.2 35.4 L100 38.4 L98.8 35.4 L95.8 34.2 L98.8 33 Z" />
        </g>
      )}
      {mood === 'scared' && (
        <g fill="#8fd3ff" stroke={INK} strokeWidth={1.3} className="mascot__sweat">
          <path d="M92 64 Q87.5 72 92 78 Q96.5 72 92 64 Z" />
          <path d="M28 70 Q24 77 28 82 Q32 77 28 70 Z" />
        </g>
      )}
      {mood === 'angry' && (
        <>
          <g fill="#fff" stroke={INK} strokeWidth={1.2} className="mascot__steam">
            <circle cx={23} cy={32} r={4} />
            <circle cx={17} cy={23} r={3} />
            <circle cx={97} cy={32} r={4} />
            <circle cx={103} cy={23} r={3} />
          </g>
          <path d="M92 53 Q98 53 98 59 M104 53 Q98 53 98 59 M92 65 Q98 65 98 59 M104 65 Q98 65 98 59" fill="none" stroke={RED} strokeWidth={2.6} strokeLinecap="round" className="mascot__vein" />
        </>
      )}
      {mood === 'thinking' && (
        <g fill="#fff" stroke={INK} strokeWidth={1.4} className="mascot__thought">
          <circle cx={101} cy={73} r={2.2} />
          <circle cx={106} cy={65} r={3.2} />
          <circle cx={111} cy={54} r={4.4} />
        </g>
      )}
    </svg>
  )
}
