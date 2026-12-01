/**
 * The pot (קופה) as a golden gate with its amount underneath, as in the original game.
 *
 * @param props.pot Points currently in the pot.
 */
export function PotGate({ pot }: { pot: number }) {
  return (
    <div className="pot" title="הקופה: מי שמניח אות על יהלום לוקח אותה">
      <div className="pot__label">קופה</div>
      <svg viewBox="0 0 20 24" className="pot__gate" aria-hidden="true">
        <path d="M2 23V9a8 8 0 0 1 16 0v14z" fill="#e0a526" stroke="#5a3a00" strokeWidth="1.4" />
        <path d="M6 23V9.5M10 23V3M14 23V9.5" stroke="#5a3a00" strokeWidth="1.2" />
        <path d="M2 14h16" stroke="#5a3a00" strokeWidth="1.2" />
      </svg>
      <div className="pot__amount" key={pot}>
        {pot}
      </div>
    </div>
  )
}
