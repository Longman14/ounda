'use client';

import { ArrowUpRight, CircleAlert, ExternalLink, ShieldCheck, Sparkles } from 'lucide-react';
import { formatBytes, formatCount, displayPath } from '@/lib/format';
import type { SelectedItem, SpaceHog, SummaryData } from '@/lib/types';

const levelLabel: Record<SpaceHog['level'], string> = {
  safe: 'Regenerable',
  caution: 'Check first',
  manual: 'Review manually',
};

export function SpaceHogsView({
  summary,
  onOpen,
  onSelect,
  onReveal,
  onSelectSafe,
  selected,
}: {
  summary: SummaryData;
  onOpen: (path: string) => void;
  onSelect: (item: SelectedItem) => void;
  onReveal: (path: string) => void;
  onSelectSafe: () => void;
  selected: Map<string, SelectedItem>;
}) {
  const safe = summary.hogs.filter((hog) => hog.level === 'safe');
  const safeTotal = safe.reduce((sum, hog) => sum + hog.size, 0);
  const allTotal = summary.hogs.reduce((sum, hog) => sum + hog.size, 0);

  return (
    <section className="hogs-view">
      <div className="hogs-summary">
        <div className="hogs-summary-copy">
          <span className="hogs-summary-icon"><Sparkles size={18} /></span>
          <div><span>REGENERABLE FINDS</span><strong>{formatBytes(safeTotal)}</strong><p>Potential space in caches and build folders. Review each item before cleanup.</p></div>
        </div>
        <div className="hogs-summary-total"><span>ALL FINDINGS</span><b>{formatBytes(allTotal)}</b><small>{formatCount(summary.hogs.length)} locations</small></div>
        <button type="button" className="button button-primary" disabled={!safe.length} onClick={onSelectSafe}><ShieldCheck size={16} /> Select regenerable items</button>
      </div>
      <div className="hogs-list">
        {summary.hogs.map((hog) => {
          const canSelect = hog.level !== 'manual';
          const item: SelectedItem = { p: hog.path, s: hog.size, n: hog.label, kind: 'dir', fp: hog.mode === 'contents', hog: true };
          const chosen = selected.has(hog.path);
          return (
            <article className={`hog-row${chosen ? ' hog-selected' : ''}`} key={hog.path}>
              <div className="hog-row-visual"><span className={`hog-folder-art hog-art-${hog.level}`}><Sparkles size={19} /><i /></span></div>
              <div className="hog-row-main">
                <div className="hog-row-title"><h2>{hog.label}</h2><span className={`risk-label risk-${hog.level}`}>{hog.level === 'safe' ? <ShieldCheck size={13} /> : <CircleAlert size={13} />}{levelLabel[hog.level]}</span></div>
                <p>{hog.desc}</p>
                <code className="hog-path" title={hog.path}>{displayPath(hog.path)}</code>
                <span className="hog-file-count">{formatCount(hog.files)} files · {hog.mode === 'contents' ? 'Keeps this folder' : 'Removes this folder'}</span>
              </div>
              <div className="hog-row-side"><b>{formatBytes(hog.size)}</b><span>space found</span>
                <div className="hog-row-actions">
                  {canSelect && <button type="button" className={`button ${chosen ? 'button-selected' : 'button-soft'} button-small`} onClick={() => onSelect(item)}>{chosen ? 'Selected' : 'Select'}</button>}
                  <button type="button" className="icon-link" aria-label={`Explore ${hog.label}`} onClick={() => onOpen(hog.path)}><ArrowUpRight size={15} /></button>
                  <button type="button" className="icon-link" aria-label={`Show ${hog.label} in file manager`} onClick={() => onReveal(hog.path)}><ExternalLink size={14} /></button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {!summary.hogs.length && <div className="empty-report empty-hogs"><Sparkles size={24} /><b>No significant space hogs found.</b><span>Your scan did not find large caches or build folders.</span></div>}
      <p className="hogs-safety"><ShieldCheck size={15} /> “Regenerable” does not mean consequence-free. Review what each item is before clearing it.</p>
    </section>
  );
}
