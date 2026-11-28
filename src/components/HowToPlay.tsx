import { useMemo, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  FULL_RACK_BONUS,
  MAX_CONSECUTIVE_PASSES,
  POT_ANTE,
  RACK_SIZE,
  STEAL_BONUS,
} from '../engine/constants'
import { cellKey, wordCells } from '../engine/grid'
import { toDisplayWord } from '../engine/letters'
import type { CheckResult } from '../engine/rules'
import { tileFor } from '../engine/tiles'
import type { Premium } from '../engine/types'
import { buildHowToExamples, liftedBoard } from './howToExamples'
import { MiniBoard } from './MiniBoard'
import { PREMIUM_TIPS } from './Panels'
import { PixelIcon } from './PixelIcon'
import { TileView } from './Tile'
import { useEscape } from './useEscape'

const PREMIUM_ORDER: readonly Premium[] = ['DL', 'TL', 'DW', 'TW', 'GEM', 'START']

/**
 * A numbered section of the guide.
 *
 * @param props.n Section number shown in the title bar.
 * @param props.title Section heading.
 */
function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="win howto__section">
      <h2 className="win__title">
        <span>
          {n}. {title}
        </span>
      </h2>
      <div className="win__body howto__body">{children}</div>
    </section>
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
 * @param props.finalLast Draw the last letter in its final form, as at the end of a word.
 */
function TileRow({ letters, finalLast = false }: { letters: string; finalLast?: boolean }) {
  const list = Array.from(letters)
  return (
    <div className="howto__tiles">
      {list.map((letter, i) => (
        <TileView key={i} tile={tileFor(letter, i)} final={finalLast && i === list.length - 1} />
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
  const words = check.resolution.words.map((w) => `${toDisplayWord(w.text)} (${w.score})`).join(' · ')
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
export function HowToPlay() {
  const navigate = useNavigate()
  const location = useLocation()
  // The page that opened this guide says where "back" goes; a direct visit to the URL goes to the menu.
  const from: 'menu' | 'game' = (location.state as { from?: string } | null)?.from === 'game' ? 'game' : 'menu'
  const close = () => navigate(from === 'game' ? '/game' : '/')
  useEscape(close)
  const ex = useMemo(() => buildHowToExamples(), [])

  const backLabel = from === 'game' ? 'חזרה למשחק' : 'חזרה לתפריט'
  const hot = new Set(wordCells(ex.steal.victim).map((c) => cellKey(c.row, c.col)))

  return (
    <main className="howto">
      <header className="howto__bar">
        <h1 className="font-display text-3xl text-gold [text-shadow:3px_3px_0_#000]">איך משחקים?</h1>
        <button className="btn btn--grey" onClick={close}>
          {backLabel}
        </button>
      </header>

      <div className="howto__content">
        <Section n={1} title="המטרה והלוח">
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

        <Section n={2} title="האותיות והנקודות">
          <p>
            כל אות היא אריח. המספר הקטן בפינה הוא <strong>ערך האות</strong> בנקודות: אותיות נפוצות שוות פחות,
            אותיות נדירות שוות יותר (עד 5).
          </p>
          <Figure caption="י ו שוות 1 · א ב שוות 2 · ש כ 3 · ס ג 4 · צ 5. הטבלה המלאה בכפתור ״טבלת אותיות״ במשחק.">
            <TileRow letters="יואבשכסגצ" />
          </Figure>
          <p>
            <strong>אותיות סופיות</strong> (ך ם ן ף ץ) הן אותה אות כמו כ מ נ פ צ. אין להן אריחים משלהן: המשחק מציג
            אוטומטית את הצורה הסופית כשהאות בסוף מילה.
          </p>
          <Figure caption="האות מ בסוף המילה מוצגת ם. זה אותו אריח.">
            <TileRow letters="שלומ" finalLast />
          </Figure>
        </Section>

        <Section n={3} title="המחסן והתור">
          <p>
            במחסן שלך תמיד {RACK_SIZE} אותיות. בכל תור אתה מניח אות אחת או יותר על הלוח ואז מושך מהשקית עד שחזרת
            ל־{RACK_SIZE}.
          </p>
          <Figure caption="מחסן לדוגמה.">
            <TileRow letters="שלומדגא" />
          </Figure>
          <ul className="howto__list">
            <li>גרור אות מהמחסן אל משבצת בלוח, או לחץ על האות ואז על המשבצת.</li>
            <li>לחיצה על אות שכבר הנחת מחזירה אותה למחסן. ״החזר הכל״ (או Esc) מחזיר את כולן.</li>
            <li>״סיים תור״ (או Enter) מאשר את המהלך. הכפתור נדלק רק כשהמהלך חוקי.</li>
            <li>מתחת למחסן תראה בזמן אמת אילו מילים נוצרו, כמה הן שוות, או למה המהלך לא חוקי.</li>
          </ul>
        </Section>

        <Section n={4} title="המילה הראשונה">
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

        <Section n={5} title="בניית מילים על הלוח">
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

        <Section n={6} title="משבצות בונוס">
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

        <Section n={7} title="הקופה והיהלום">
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

        <Section n={8} title="גניבת מילה">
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

        <Section n={9} title="בונוס, דילוג וסוף המשחק">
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
