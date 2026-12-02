import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  FULL_RACK_BONUS,
  LOCK_VALUES,
  MAX_CONSECUTIVE_PASSES,
  POT_ANTE,
  RACK_SIZE,
  STEAL_BONUS,
  WOOL_BALLS,
} from '../../engine/constants'
import { cellKey, wordCells } from '../../engine/grid'
import type { CheckResult } from '../../engine/rules'
import { bindWool, tileFor, woolBall } from '../../engine/tiles'
import type { Premium } from '../../engine/types'
import { buildHowToExamples, liftedBoard } from './howToExamples'
import { MiniBoard } from './MiniBoard'
import { PREMIUM_TIPS } from '../../ui/premiums'
import { PixelIcon } from '../../ui/PixelIcon'
import { LockIcon } from '../../ui/LockIcon'
import { TileView } from '../../ui/Tile'
import { WoolIcon } from '../../ui/WoolIcon'
import { useEscape } from '../../ui/useEscape'
import './how-to-play.css'

const PREMIUM_ORDER: readonly Premium[] = ['DL', 'TL', 'DW', 'TW', 'GEM', 'START']

/** Section headings in order; the single source for both the section title bars and the table of contents. */
const SECTION_TITLES: readonly string[] = [
  'המטרה והלוח',
  'האותיות והנקודות',
  'המחסן והתור',
  'המילה הראשונה',
  'בניית מילים על הלוח',
  'משבצות בונוס',
  'הקופה והיהלום',
  'גניבת מילה',
  'מנעולים',
  'בונוס, דילוג וסוף המשחק',
]

/**
 * DOM id of a guide section, used as the scroll target of its table-of-contents entry.
 *
 * @param n 1-based section number.
 */
const sectionId = (n: number) => `howto-section-${n}`

/**
 * A numbered section of the guide.
 *
 * @param props.n 1-based section number; selects the heading from SECTION_TITLES and the anchor id.
 */
function Section({ n, children }: { n: number; children: ReactNode }) {
  return (
    <section id={sectionId(n)} className="win howto__section">
      <h2 className="win__title">
        <span>
          {n}. {SECTION_TITLES[n - 1]}
        </span>
      </h2>
      <div className="win__body howto__body">{children}</div>
    </section>
  )
}

/**
 * Fixed table of contents: one clickable entry per section, with the section currently in view highlighted.
 *
 * @param props.scrollRoot The scrolling container the sections live in, used to watch which one is visible.
 */
function TableOfContents({ scrollRoot }: { scrollRoot: HTMLElement | null }) {
  const [active, setActive] = useState(1)

  useEffect(() => {
    if (!scrollRoot) return
    /**
     * Picks the last section whose top has scrolled past the reading line near the top of the screen.
     */
    const update = () => {
      const line = scrollRoot.getBoundingClientRect().top + 140
      let current = 1
      SECTION_TITLES.forEach((_, i) => {
        const el = document.getElementById(sectionId(i + 1))
        if (el && el.getBoundingClientRect().top <= line) current = i + 1
      })
      setActive(current)
    }
    update()
    scrollRoot.addEventListener('scroll', update, { passive: true })
    return () => scrollRoot.removeEventListener('scroll', update)
  }, [scrollRoot])

  /**
   * Smoothly scrolls the guide to a section.
   *
   * @param n 1-based section number.
   */
  const jump = (n: number) => {
    document.getElementById(sectionId(n))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <nav className="howto__toc win" aria-label="תוכן עניינים">
      <h2 className="win__title">
        <span>תוכן עניינים</span>
      </h2>
      <ol className="win__body howto__toc-list">
        {SECTION_TITLES.map((title, i) => (
          <li key={title}>
            <button
              type="button"
              className="howto__toc-link"
              aria-current={active === i + 1 ? 'true' : undefined}
              onClick={() => jump(i + 1)}
            >
              <span className="howto__toc-num">{i + 1}</span>
              {title}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}

/**
 * A picture with a caption underneath.
 *
 * @param props.caption What the picture shows.
 */
function Figure({ caption, children }: { caption: ReactNode; children: ReactNode }) {
  return (
    <figure className="howto__figure">
      {children}
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

/**
 * A row of real tiles, each showing its true point value from the game's letter table.
 *
 * @param props.letters Letters to show, in reading order.
 */
function TileRow({ letters }: { letters: string }) {
  const list = Array.from(letters)
  return (
    <div className="howto__tiles">
      {list.map((letter, i) => (
        <TileView key={i} tile={tileFor(letter, i)} />
      ))}
    </div>
  )
}

/**
 * What the real rules said about an example move: the words it forms and the points, or why it was refused.
 *
 * @param props.check The engine's verdict on the move.
 */
function Verdict({ check }: { check: CheckResult }) {
  if (!check.ok) return <span className="text-bad">✗ {check.reason}</span>
  const words = check.resolution.words.map((w) => `${w.text} (${w.score})`).join(' · ')
  return (
    <span className="text-good">
      ✓ {words}
      {check.potWon > 0 ? ` · קופה +${check.potWon}` : ''} · סה״כ +{check.gain}
    </span>
  )
}

/**
 * The how-to-play screen: every rule of the game explained with real tiles, real board pictures and
 * examples whose points come from the game's own rules. Esc or the buttons go back.
 */
export function HowToPlayScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  // The page that opened this guide says where "back" goes; a direct visit to the URL goes to the menu.
  const from: 'menu' | 'game' = (location.state as { from?: string } | null)?.from === 'game' ? 'game' : 'menu'
  const close = () => navigate(from === 'game' ? '/game' : '/')
  useEscape(close)
  const ex = useMemo(() => buildHowToExamples(), [])
  // State (not a ref) so the table of contents re-subscribes once the scroll container exists.
  const [root, setRoot] = useState<HTMLElement | null>(null)

  const backLabel = from === 'game' ? 'חזרה למשחק' : 'חזרה לתפריט'
  const hot = new Set(wordCells(ex.steal.victim).map((c) => cellKey(c.row, c.col)))

  return (
    <main className="howto" ref={setRoot}>
      <TableOfContents scrollRoot={root} />
      <header className="howto__bar">
        <h1 className="font-display text-3xl text-gold [text-shadow:3px_3px_0_#000]">איך משחקים?</h1>
        <button className="btn btn--grey" onClick={close}>
          {backLabel}
        </button>
      </header>

      <div className="howto__content">
        <Section n={1}>
          <p>
            אתה וחתולי בונים מילים בעברית על לוח משותף אחד, כמו בתשבץ. מי שצובר יותר נקודות כשהמשחק נגמר – מנצח.
          </p>
          <p>
            הלוח הוא ריבוע של 10×10 משבצות. סביב הגבול יש <strong>במות זהב</strong> קטנות עם בונוסים, וגם עליהן
            אפשר להניח אותיות. מיקום הבמות מוגרל מחדש בכל משחק.
          </p>
          <Figure caption="לוח באמצע משחק. האותיות האדומות הן של חתולי, והאות עם המסגרת היא אות שאתה מניח עכשיו.">
            <MiniBoard
              board={ex.overview.board}
              layout={ex.overview.layout}
              pending={ex.overview.pending}
              pendingOk={ex.overview.check.ok}
              top={0}
              left={0}
              rows={12}
              cols={12}
              size={28}
              label="לוח המשחק עם במות בונוס סביב הגבול"
            />
          </Figure>
        </Section>

        <Section n={2}>
          <p>
            כל אות היא אריח. המספר הקטן בפינה הוא <strong>ערך האות</strong> בנקודות: אותיות נפוצות שוות פחות,
            אותיות נדירות שוות יותר (עד 5).
          </p>
          <Figure caption="י ו שוות 1 · א ב שוות 2 · ש כ 3 · ס ג 4 · צ 5. הטבלה המלאה בכפתור ״טבלת אותיות״ במשחק.">
            <TileRow letters="יואבשכסגצ" />
          </Figure>
          <p>
            <strong>אותיות סופיות</strong> (ך ם ן ף ץ) הן אותה אות כמו כ מ נ פ צ. אין להן אריחים משלהן, והמשחק אף פעם
            לא מציג אותן: האות תמיד נראית בצורתה הרגילה, גם בסוף מילה, והמילון מזהה את המילה בכל מקרה.
          </p>
          <Figure caption="האות מ בסוף המילה נשארת מ. המשחק מתייחס אליה כאל אותה אות.">
            <TileRow letters="שלומ" />
          </Figure>
        </Section>

        <Section n={3}>
          <p>
            במחסן שלך תמיד {RACK_SIZE} אותיות. בכל תור אתה מניח אות אחת או יותר על הלוח ואז מושך מהשקית עד שחזרת
            ל־{RACK_SIZE}.
          </p>
          <Figure caption="מחסן לדוגמה.">
            <TileRow letters="שלומדגא" />
          </Figure>
          <Figure caption="כדור צמר במחסן, ואחרי שהונח על הלוח ונבחרה לו האות ג: הוא נראה כמו האות, עם תג צמר קטן, ושווה 0.">
            <div className="howto__tiles">
              <TileView tile={woolBall(900)} />
              <TileView tile={bindWool(woolBall(901), 'ג')} />
            </div>
          </Figure>
          <ul className="howto__list">
            <li>גרור אות מהמחסן אל משבצת בלוח, או לחץ על האות ואז על המשבצת.</li>
            <li>לחיצה על אות שכבר הנחת מחזירה אותה למחסן. ״החזר הכל״ (או Esc) מחזיר את כולן.</li>
            <li>״סיים תור״ (או Enter) מאשר את המהלך. הכפתור נדלק רק כשהמהלך חוקי.</li>
            <li>מתחת למחסן תראה בזמן אמת אילו מילים נוצרו, כמה הן שוות, או למה המהלך לא חוקי.</li>
          </ul>
        </Section>

        <Section n={4}>
          <p>
            המילה הראשונה במשחק חייבת לעבור דרך אחד מ<strong>ארבעת כוכבי הפתיחה</strong> במרכז הלוח. אפשר להניח
            אותה לרוחב או לאורך. הכוכבים מכפילים את המילה פעם אחת.
          </p>
          <Figure caption={<Verdict check={ex.first.check} />}>
            <MiniBoard
              board={ex.first.board}
              layout={ex.first.layout}
              pending={ex.first.pending}
              pendingOk={ex.first.check.ok}
              top={4}
              left={3}
              rows={4}
              cols={6}
              label="המילה שלום מונחת על כוכבי הפתיחה"
            />
          </Figure>
        </Section>

        <Section n={5}>
          <ul className="howto__list">
            <li>כל האותיות שמניחים בתור אחד חייבות להיות <strong>בשורה אחת או בעמודה אחת</strong>, בלי רווחים.</li>
            <li>המילה חייבת <strong>להתחבר</strong> לאותיות שכבר על הלוח.</li>
            <li>
              כל מילה שנוצרת, גם מילה צדדית שנוצרה בטעות, חייבת להיות <strong>במילון</strong>. כל המילים נספרות
              לניקוד.
            </li>
          </ul>
          <div className="howto__pair">
            <Figure caption={<Verdict check={ex.connect.check} />}>
              <MiniBoard
                board={ex.connect.board}
                layout={ex.connect.layout}
                pending={ex.connect.pending}
                pendingOk={ex.connect.check.ok}
                top={3}
                left={3}
                rows={5}
                cols={6}
                label="האות א מונחת מעל ש ויוצרת את המילה אש"
              />
            </Figure>
            <Figure caption={<Verdict check={ex.rejected.check} />}>
              <MiniBoard
                board={ex.rejected.board}
                layout={ex.rejected.layout}
                pending={ex.rejected.pending}
                pendingOk={ex.rejected.check.ok}
                top={3}
                left={3}
                rows={5}
                cols={6}
                label="האות ט מונחת מעל ו ויוצרת מילה שלא קיימת"
              />
            </Figure>
          </div>
        </Section>

        <Section n={6}>
          <p>
            הבונוסים יושבים על הבמות שסביב הלוח. הם עובדים <strong>רק על אותיות חדשות</strong> שהנחת בתור הזה, לא
            על אותיות שכבר היו על הלוח.
          </p>
          <ul className="howto__bonuses">
            {PREMIUM_ORDER.map((kind) => (
              <li key={kind}>
                <div className={`cell cell--${kind.toLowerCase()} howto__bonus-cell`}>
                  <PixelIcon kind={kind} className="cell__icon" />
                </div>
                <span>{PREMIUM_TIPS[kind]}</span>
              </li>
            ))}
          </ul>
          <Figure caption={<Verdict check={ex.letterBonus.check} />}>
            <MiniBoard
              board={ex.letterBonus.board}
              layout={ex.letterBonus.layout}
              pending={ex.letterBonus.pending}
              pendingOk={ex.letterBonus.check.ok}
              top={0}
              left={4}
              rows={4}
              cols={3}
              label="האות ה מונחת על במת דובדבן ומאריכה את המילה לב"
            />
          </Figure>
        </Section>

        <Section n={7}>
          <p>
            כל מהלך מוסיף {POT_ANTE} נקודות ל<strong>קופה</strong> המשותפת. מי שמניח אות על <strong>יהלום</strong>{' '}
            לוקח את כל הקופה, כולל התוספת של המהלך שלו.
          </p>
          <Figure
            caption={
              <>
                הקופה הייתה {ex.pot.potBefore}. <Verdict check={ex.pot.check} />
              </>
            }
          >
            <MiniBoard
              board={ex.pot.board}
              layout={ex.pot.layout}
              pending={ex.pot.pending}
              pendingOk={ex.pot.check.ok}
              top={0}
              left={7}
              rows={3}
              cols={4}
              label="האות ל מונחת על במת יהלום ומנצחת את הקופה"
            />
          </Figure>
        </Section>

        <Section n={8}>
          <p>
            זו הדרך לקחת נקודות מהיריב. מילה של חתולי שמהבהבת באדום ניתנת לגנבה: לוחצים עליה, והאותיות שלה עולות
            אליך.
          </p>
          <ul className="howto__list">
            <li>מותר לגנוב מילה של שתי אותיות ומעלה שאף מילה אחרת לא חוצה אותה, ושיש בה לפחות אות אחת של היריב.</li>
            <li>חייבים להשתמש בכל אותיות המילה ולהוסיף <strong>לפחות אות אחת מהמחסן</strong>.</li>
            <li>מותר לסדר את האותיות מחדש, ולהניח את המילה החדשה בכל מקום חוקי.</li>
            <li>על גניבה מקבלים בונוס של +{STEAL_BONUS}.</li>
          </ul>
          <div className="howto__pair">
            <Figure caption="לפני: דג של חתולי, מסומנת באדום.">
              <MiniBoard
                board={ex.steal.board}
                layout={ex.steal.layout}
                hot={hot}
                top={4}
                left={3}
                rows={3}
                cols={6}
                label="המילה דג של חתולי מסומנת לגנבה"
              />
            </Figure>
            <Figure
              caption={
                <>
                  אחרי: דג + ל = דגל. הכתומות הן האותיות שגנבת. המילה על הכוכבים ולכן מוכפלת. <Verdict check={ex.steal.check} />
                </>
              }
            >
              <MiniBoard
                board={liftedBoard(ex.steal)}
                layout={ex.steal.layout}
                pending={ex.steal.pending}
                pendingOk={ex.steal.check.ok}
                pendingTone={(tile) => (ex.steal.liftedIds.has(tile.id) ? 'lifted' : 'rack')}
                top={4}
                left={3}
                rows={3}
                cols={6}
                label="המילה דגל אחרי הגניבה"
              />
            </Figure>
          </div>
        </Section>

        <Section n={9}>
          <p>
            מנעול סוגר משבצת ריקה בלוח: <strong>אי אפשר להניח בה אות</strong>, ולכן אי אפשר להאריך או להשלים מילה
            דרכה, עד שהמנעול נגמר. זה הכלי להגן על מילה או לחסום ליריב את הדרך לבונוס.
          </p>
          <ul className="howto__list">
            <li>לכל שחקן {LOCK_VALUES.length} מנעולים: {LOCK_VALUES.join(', ')} (מספר התורות שהמנעול מחזיק).</li>
            <li>
              גוררים מנעול מהמחסן אל <strong>כל משבצת ריקה</strong> בלוח, גם על במת בונוס. אפשר גם ללחוץ על המנעול
              ואז על המשבצת. אי אפשר להניח מנעול לפני שהונחה המילה הראשונה.
            </li>
            <li>
              הנחת מנעול <strong>עולה לך את כל התור</strong>: בלי מילה, בלי ניקוד ובלי משיכה מהשקית.
            </li>
            <li>כל תור של כל אחד מהשחקנים מוריד את הספירה ב־1. כשהיא מגיעה ל־0 המנעול נעלם.</li>
          </ul>
          <Figure caption="המשבצת אחרי דג נעולה ל־3 תורות: אי אפשר להוסיף שם ל ולהפוך את דג ל־דגל, וגם לא לגנוב אליה.">
            <div className="howto__tiles">
              <LockIcon value={3} />
              <TileView tile={tileFor('ג', 1)} />
              <TileView tile={tileFor('ד', 0)} />
            </div>
          </Figure>
        </Section>

        <Section n={10}>
          <ul className="howto__list">
            <li>
              <strong>בונוס:</strong> מניחים את כל {RACK_SIZE} האותיות במהלך אחד? מקבלים עוד +{FULL_RACK_BONUS}.
            </li>
            <li>
              <strong>החלפה:</strong> ״החלפת אותיות״ מחליפה את כל המחסן, כל עוד נשארו בשקית לפחות {RACK_SIZE} אותיות.
              זה עולה לך את התור.
            </li>
            <li>
              <strong>דילוג:</strong> ״דלג״ מוותר על התור.
            </li>
            <li>
              <strong>כדור צמר <WoolIcon className="inline-block h-5 w-5 align-text-bottom" />:</strong> במשחק של שני שחקנים אנושיים יש בשקית {WOOL_BALLS} כדורי צמר. כדור צמר מחליף
              כל אות לבחירתך (בוחרים אחרי שמניחים אותו על הלוח) ושווה 0 נקודות. מול חתול אין כדורי צמר.
            </li>
            <li>
              <strong>סוף המשחק:</strong> כשהשקית והמחסן ריקים, אחרי {MAX_CONSECUTIVE_PASSES} דילוגים או החלפות
              ברצף, או כשלוחצים ״סיום משחק״. הניקוד הגבוה מנצח.
            </li>
          </ul>
          <Figure caption={`אם הנחת את כל ${RACK_SIZE} האותיות במהלך אחד – בונוס של +${FULL_RACK_BONUS}.`}>
            <TileRow letters="שלומדגא" />
          </Figure>
        </Section>

        <div className="howto__footer">
          <button className="btn btn--go" onClick={close}>
            {from === 'game' ? 'הבנתי, בוא נמשיך' : 'הבנתי, בוא נשחק'}
          </button>
        </div>
      </div>
    </main>
  )
}
