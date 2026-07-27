export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand" aria-label="Focus">
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      {!compact && <span>focus.</span>}
    </div>
  )
}
