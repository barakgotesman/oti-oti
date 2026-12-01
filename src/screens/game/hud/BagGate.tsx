const INK = '#111111'
const TAN = '#d9a35b'
const TAN_LIGHT = '#f0c98a'
const TAN_DARK = '#8a5a24'

/**
 * The tile bag (שקית) as a pixel-art sack with a letter on it and the tiles still inside underneath,
 * styled like the pot gate beside it. It is its own readout (not an LED) because it counts tiles, not points.
 *
 * @param props.count Tiles left in the shared draw bag.
 */
export function BagGate({ count }: { count: number }) {
  return (
    <div className="pot bag" title="בשקית: האותיות שנשארו לשליפה. כשהיא ריקה המשחק מתקרב לסיומו">
      <div className="pot__label">בשקית</div>
      <svg viewBox="0 0 16 15" shapeRendering="crispEdges" className="bag__sack" aria-hidden="true">
        {/* outline */}
        <rect x="5" y="1" width="6" height="2" fill={INK} />
        <rect x="6" y="3" width="4" height="1" fill={INK} />
        <rect x="5" y="4" width="6" height="1" fill={INK} />
        <rect x="3" y="5" width="10" height="2" fill={INK} />
        <rect x="2" y="7" width="12" height="3" fill={INK} />
        <rect x="1" y="10" width="14" height="5" fill={INK} />
        {/* sack cloth with a bevel */}
        <rect x="6" y="2" width="4" height="1" fill={TAN} />
        <rect x="7" y="3" width="2" height="1" fill={TAN} />
        <rect x="4" y="6" width="8" height="1" fill={TAN} />
        <rect x="3" y="7" width="10" height="3" fill={TAN} />
        <rect x="2" y="10" width="12" height="4" fill={TAN} />
        <rect x="4" y="6" width="1" height="1" fill={TAN_LIGHT} />
        <rect x="3" y="7" width="1" height="3" fill={TAN_LIGHT} />
        <rect x="2" y="10" width="1" height="4" fill={TAN_LIGHT} />
        <rect x="12" y="7" width="1" height="3" fill={TAN_DARK} />
        <rect x="13" y="10" width="1" height="4" fill={TAN_DARK} />
        <rect x="2" y="13" width="12" height="1" fill={TAN_DARK} />
        {/* the rope tying the neck */}
        <rect x="6" y="4" width="4" height="1" fill="#d82020" />
        <text
          x="8"
          y="12.4"
          textAnchor="middle"
          fontSize="6.5"
          fontFamily="var(--font-display), sans-serif"
          fill={INK}
          shapeRendering="auto"
        >
          א
        </text>
      </svg>
      <div className="pot__amount" key={count}>
        {count}
      </div>
    </div>
  )
}
