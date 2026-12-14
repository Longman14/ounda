export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand-mark${compact ? ' brand-mark-compact' : ''}`} aria-hidden="true">
      <img src="/Ounda-Live.jpeg" alt="" />
    </span>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a className="brand" href="/" aria-label="Ounda home">
      <BrandMark compact={compact} />
      <span>Ounda</span>
    </a>
  );
}
