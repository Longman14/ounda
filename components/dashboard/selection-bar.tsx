'use client';

import { ArrowRight, Trash2, X } from 'lucide-react';
import { formatBytes, formatCount } from '@/lib/format';
import type { SelectedItem } from '@/lib/types';

export function SelectionBar({
  items,
  onClear,
  onReview,
}: {
  items: SelectedItem[];
  onClear: () => void;
  onReview: () => void;
}) {
  if (!items.length) return null;
  const total = items.reduce((sum, item) => sum + item.s, 0);

  return (
    <div className="selection-bar" role="region" aria-label="Selected items">
      <div className="selection-count"><span className="selection-check">✓</span><b>{formatCount(items.length)}</b><span>selected</span><i /><b>{formatBytes(total)}</b><span>to review</span></div>
      <div className="selection-actions">
        <button type="button" className="selection-clear" onClick={onClear}><X size={15} /> Clear selection</button>
        <button type="button" className="button button-primary" onClick={onReview}><Trash2 size={15} /> Review cleanup <ArrowRight size={14} /></button>
      </div>
    </div>
  );
}
