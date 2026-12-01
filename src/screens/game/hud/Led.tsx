/**
 * A seven-segment-style LED readout (yellow on black), like the score displays in the original game.
 *
 * @param props.value Text or number to show.
 * @param props.label Small caption above the display.
 * @param props.digits Minimum width in characters; shorter values are left-padded with dim "8"s.
 */
export function Led({ value, label, digits = 3 }: { value: string | number; label?: string; digits?: number }) {
  const text = String(value)
  const pad = Math.max(0, digits - text.length)
  return (
    <div className="led-wrap">
      {label && <div className="led-label">{label}</div>}
      <div className="led" dir="ltr" aria-label={`${label ?? ''} ${text}`.trim()}>
        <span className="led__off" aria-hidden="true">
          {'8'.repeat(pad)}
        </span>
        {text}
      </div>
    </div>
  )
}
