import type { PlayerStats } from '../../../engine/stats'

/**
 * The game-over comparison: words laid, steals, pot wins and each player's best move.
 *
 * @param props.names Display names, indexed by player id.
 * @param props.stats Per-player summary from `computeStats`.
 */
export function StatsTable({ names, stats }: { names: readonly [string, string]; stats: readonly [PlayerStats, PlayerStats] }) {
  const rows: readonly [string, (s: PlayerStats) => string][] = [
    ['מילים', (s) => String(s.words)],
    ['גניבות', (s) => String(s.steals)],
    ['קופות', (s) => (s.potsWon === 0 ? '—' : `${s.potsWon} (${s.potPoints})`)],
    ['המהלך הכי טוב', (s) => (s.best === null ? '—' : `${s.best.word} · ${s.best.score}`)],
  ]
  return (
    <table className="stats-table">
      <thead>
        <tr>
          <th />
          <th>{names[0]}</th>
          <th>{names[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value(stats[0])}</td>
            <td>{value(stats[1])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
