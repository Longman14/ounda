'use client';

import { useMemo } from 'react';
import {
  ArrowUpRight,
  CheckCheck,
  CircleCheck,
  CopyCheck,
  ExternalLink,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { basename, dirname, displayPath, formatBytes, formatCount, formatDuration, formatPercent, formatDate, shortPath } from '@/lib/format';
import type { DuplicateStatus, SelectedItem } from '@/lib/types';

export function DuplicatesView({
  status,
  selected,
  onSelect,
  onReveal,
  onStart,
  onCancel,
  onSelectExtras,
}: {
  status: DuplicateStatus | null;
  selected: Map<string, SelectedItem>;
  onSelect: (item: SelectedItem) => void;
  onReveal: (path: string) => void;
  onStart: () => void;
  onCancel: () => void;
  onSelectExtras: () => void;
}) {
  const groups = status?.groups || [];
  const wasted = useMemo(() => groups.reduce((sum, group) => sum + group.wasted, 0), [groups]);
  const filesChecked = status?.total ? formatPercent(status.done || 0, status.total) : 0;

  if (!status || status.state === 'idle') {
    return (
      <section className="duplicate-empty">
        <div className="duplicate-empty-art"><CopyCheck size={26} /><span /><span /></div>
        <div className="duplicate-empty-copy">
          <h2>Find identical copies.</h2>
          <p>SpaceScope checks files of 1 MB or larger, then verifies matches byte-for-byte. Similar names alone are never enough.</p>
          <button type="button" className="button button-primary" onClick={onStart}><CopyCheck size={16} /> Find duplicates</button>
        </div>
        <div className="duplicate-empty-note"><ShieldCheck size={15} /> Nothing is selected or removed during this check.</div>
      </section>
    );
  }

  if (status.state === 'running') {
    return (
      <section className="duplicate-progress">
        <span className="duplicate-progress-icon"><LoaderCircle className="spin" size={22} /></span>
        <div className="duplicate-progress-copy">
          <h2>{status.phase || 'Checking for duplicates…'}</h2>
          <p>{status.total ? `${formatBytes(status.done || 0)} of ${formatBytes(status.total)} verified` : 'Preparing the file comparison…'}</p>
          {status.total ? <div className="duplicate-progress-track"><i style={{ width: `${filesChecked}%` }} /></div> : <div className="duplicate-indeterminate"><i /></div>}
          <p className="duplicate-progress-note">Files are compared locally. Larger files can take longer to verify.</p>
        </div>
        <button type="button" className="button button-soft" onClick={onCancel}>Cancel check</button>
      </section>
    );
  }

  if (status.state === 'error') {
    return <div className="duplicate-error"><CircleCheck size={20} /><div><b>Duplicate check did not finish.</b><p>{status.error || 'Try running it again.'}</p></div><button type="button" className="button button-soft" onClick={onStart}>Try again</button></div>;
  }

  return (
    <section className="duplicate-results">
      {groups.length > 0 ? (
        <>
          <div className="duplicate-summary">
            <div className="duplicate-saved-icon"><CopyCheck size={21} /></div>
            <div className="duplicate-summary-main"><span>POTENTIALLY RECOVERABLE</span><strong>{formatBytes(wasted)}</strong><p>{formatCount(groups.length)} verified duplicate set{groups.length === 1 ? '' : 's'} found</p></div>
            <div className="duplicate-summary-actions">
              <button type="button" className="button button-soft" onClick={onSelectExtras}><CheckCheck size={15} /> Select extras, keep oldest</button>
              <button type="button" className="icon-link" onClick={onStart} aria-label="Run duplicate check again"><RotateCcw size={15} /></button>
            </div>
          </div>
          <div className="duplicate-group-list">
            {groups.map((group, groupIndex) => (
              <article className="duplicate-group" key={`${group.files[0]?.p}-${groupIndex}`}>
                <header className="duplicate-group-header">
                  <div><span className="duplicate-set-number">SET {String(groupIndex + 1).padStart(2, '0')}</span><h2>{formatCount(group.files.length)} identical copies <span>{formatBytes(group.size)} each</span></h2></div>
                  <span className="duplicate-waste">{formatBytes(group.wasted)} duplicate space</span>
                </header>
                <div className="duplicate-files">
                  {group.files.map((file) => {
                    const chosen = selected.has(file.p);
                    return (
                      <div className={`duplicate-file-row${chosen ? ' row-selected' : ''}`} key={file.p}>
                        <button className={`row-check${chosen ? ' checked' : ''}`} type="button" aria-label={`Select ${basename(file.p)}`} onClick={() => onSelect({ p: file.p, s: group.size, n: basename(file.p), kind: 'file' })}>{chosen ? <span>✓</span> : null}</button>
                        <span className="duplicate-file-art"><CopyCheck size={16} /></span>
                        <span className="duplicate-file-copy"><b>{basename(file.p)}</b><small title={file.p}>{shortPath(displayPath(dirname(file.p)), 72)}</small></span>
                        <span className="duplicate-file-date">{formatDate(file.m)}</span>
                        <button type="button" className="icon-link" aria-label={`Show ${basename(file.p)} in file manager`} onClick={() => onReveal(file.p)}><ExternalLink size={14} /></button>
                      </div>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="duplicate-no-results">
          <span><CircleCheck size={24} /></span><h2>No duplicate files found.</h2>
          <p>Among files of 1 MB or larger in this scan, every file checked was unique.</p>
          <button type="button" className="button button-soft" onClick={onStart}><RotateCcw size={15} /> Run the check again</button>
        </div>
      )}
      <p className="duplicate-safety"><ShieldCheck size={15} /> Review every copy. Keep at least one version before removing duplicates.</p>
    </section>
  );
}
