import { HardDrive } from 'lucide-react';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand-mark${compact ? ' brand-mark-compact' : ''}`} aria-hidden="true">
      <HardDrive size={compact ? 17 : 20} strokeWidth={2.25} />
      <i />
    </span>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a className="brand" href="/" aria-label="SpaceScope home">
      <BrandMark compact={compact} />
      <span>SpaceScope</span>
    </a>
  );
}
