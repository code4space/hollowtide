import { Drawn } from '../Drawn'
import './chart.css'

// The table is there before the chart is
export const ChartUnrolling = () => (
  <div className="chart-room chart-waiting" role="status" data-testid="skeleton">
    <div className="chart-table" aria-hidden />
    <div className="chart-rolled">
      <Drawn name="scrolls" />
      <p>Unrolling the chart...</p>
    </div>
  </div>
)
