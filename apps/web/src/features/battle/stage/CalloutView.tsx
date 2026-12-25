import type { Callout } from '../frame'

export function CalloutView({ callout, top }: { callout: Callout; top: number }) {
  const { kind, text, detail, icon, element } = callout
  return (
    <div key={text} className="callout" data-kind={kind} data-element={element} style={{ top }} aria-hidden>
      {icon && <img src={icon} alt="" />}
      <p>
        <strong>{text}</strong>
        {detail && <span>{detail}</span>}
      </p>
    </div>
  )
}
