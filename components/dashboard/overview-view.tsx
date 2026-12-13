'use client';

import {
  ArrowRight,
  ArrowUpRight,
  FileStack,
  Folder,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CategoryArtwork } from '@/components/dashboard/category-artwork';
import type { DashboardView } from '@/components/dashboard/sidebar';
import { formatBytes, formatCount, formatDuration, formatPercent, shortPath, displayPath, basename, dirname } from '@/lib/format';
import type { SelectedItem, SummaryData } from '@/lib/types';

export function OverviewView({
  summary,
  onNavigate,
  onOpen,
  onSelect,
  onFilterCategory,
  selected,
}: {
  summary: SummaryData;
  onNavigate: (view: DashboardView) => void;
  onOpen: (path: string) => void;
  onSelect: (item: SelectedItem) => void;
  onFilterCategory: (category: string) => void;
  selected: Map<string, SelectedItem>;
}) {
  const categories = [...summary.categories].sort((a, b) => b.size - a.size);
  const safeHogs = summary.hogs.filter((hog) => hog.level === 'safe');
  const reclaimable = safeHogs.reduce((sum, hog) => sum + hog.size, 0);
  const scannedDuration = summary.finishedAt - summary.startedAt;
  const disk = summary.disk;
  const usedPercent = disk ? formatPercent(disk.used, disk.total) : 0;
  const scannedPercent = disk ? Math.min(100, formatPercent(summary.bytes, disk.total)) : 0;
  const wholeScan = summary.bytes >= (disk?.used || Number.POSITIVE_INFINITY) * 0.9;
  const visibleCategories = categories.filter((category) => category.size > 0);

  return (
    <div className="overview-view">
      <section className="overview-top">
        <article className="overview-capacity">
          <div className="capacity-heading">
            <span className="capacity-icon"><FileStack size={17} /></span>
            <span>STORAGE FOUND</span>
            <span className="capacity-finished"><i /> SCAN COMPLETE</span>
          </div>
          <div className="capacity-value">{formatBytes(summary.bytes)}</div>
          <p>{formatCount(summary.files)} files across {formatCount(summary.dirs)} folders · {formatDuration(scannedDuration)}</p>
          {disk ? (
            <div className="capacity-detail">
              <div className="capacity-bar" aria-label={`${usedPercent}% of the drive is used`}>
                <span className="capacity-scanned" style={{ width: `${scannedPercent}%` }} />
                <span className="capacity-other" style={{ width: `${Math.max(0, usedPercent - scannedPercent)}%` }} />
              </div>
              <div className="capacity-legend">
                <span><i className="legend-lime" /> This scan <b>{formatBytes(summary.bytes)}</b></span>
                <span><i className="legend-graphite" /> Used elsewhere <b>{formatBytes(Math.max(0, disk.used - summary.bytes))}</b></span>
                <span><i className="legend-free" /> Free <b>{formatBytes(disk.free)}</b></span>
              </div>
              <div className="capacity-drive-line">
                <span>{formatBytes(disk.used)} used of {formatBytes(disk.total)}</span>
                <span>{usedPercent}% used</span>
              </div>
            </div>
          ) : <p className="capacity-note">Drive capacity is not available on this system.</p>}
        </article>

        <article className="reclaim-panel">
          <div className="reclaim-top"><span className="reclaim-icon"><Sparkles size={17} /></span><span>LOW-RISK FINDS</span></div>
          {reclaimable > 20 * 1024 ** 2 ? (
            <>
              <strong>{formatBytes(reclaimable)}</strong>
              <p>in {safeHogs.length} regenerable item{safeHogs.length === 1 ? '' : 's'} like caches and build folders.</p>
              <button type="button" className="inline-action" onClick={() => onNavigate('hogs')}>Review space hogs <ArrowRight size={15} /></button>
            </>
          ) : (
            <>
              <strong className="reclaim-clear">Nothing obvious</strong>
              <p>No large caches or build folders stood out in this scan.</p>
              <button type="button" className="inline-action" onClick={() => onNavigate('files')}>See largest files <ArrowRight size={15} /></button>
            </>
          )}
        </article>
      </section>

      <section className="category-section">
        <div className="section-title-row">
          <div><h2>Where your space went</h2><p>File types ordered by the storage they use.</p></div>
          <button type="button" className="text-button" onClick={() => onNavigate('files')}>Inspect files <ArrowUpRight size={15} /></button>
        </div>
        <div className="category-map" aria-label="Storage map by file type">
          {visibleCategories.slice(0, 7).map((category, index) => (
            <button
              type="button"
              className={`category-block category-block-${index}`}
              key={category.id}
              style={{ flexGrow: Math.max(category.size, 1) }}
              onClick={() => onFilterCategory(category.id)}
              title={`${category.name}: ${formatBytes(category.size)}`}
            >
              <CategoryArtwork id={category.id} />
              <span className="category-block-label"><b>{category.name}</b><small>{formatBytes(category.size)}</small></span>
              <span className="category-block-share">{formatPercent(category.size, summary.bytes)}%</span>
            </button>
          ))}
          {!visibleCategories.length && <div className="empty-report">No file data to map in this scan.</div>}
        </div>
        <div className="category-footnote">
          <span>{visibleCategories.length} file types found</span>
          <span>Blocks sized by data volume</span>
        </div>
      </section>

      <section className="overview-lists">
        <article className="data-list-panel">
          <div className="list-panel-heading"><div><h2>Largest folders</h2><p>Biggest parts of this scan.</p></div><button type="button" className="icon-link" onClick={() => onNavigate('explorer')} aria-label="Open explorer"><ArrowUpRight size={16} /></button></div>
          {summary.topFolders.length ? summary.topFolders.slice(0, 6).map((folder, index) => (
            <button className="data-list-row folder-row" type="button" key={folder.p} onClick={() => onOpen(folder.p)}>
              <span className={`list-rank rank-${index}`}><Folder size={16} /></span>
              <span className="data-row-copy"><b>{folder.n}</b><small>{shortPath(displayPath(folder.p))}</small></span>
              <span className="data-row-size">{formatBytes(folder.s)}</span><ArrowRight className="row-arrow" size={14} />
            </button>
          )) : <p className="empty-report">No large folders found.</p>}
          <button type="button" className="panel-footer-action" onClick={() => onNavigate('explorer')}>Explore folders <ArrowRight size={14} /></button>
        </article>

        <article className="data-list-panel">
          <div className="list-panel-heading"><div><h2>Largest individual files</h2><p>Files taking the most space.</p></div><button type="button" className="icon-link" onClick={() => onNavigate('files')} aria-label="View all largest files"><ArrowUpRight size={16} /></button></div>
          {summary.top.slice(0, 6).map((file, index) => {
            const category = summary.categories[file.c];
            const item = { p: file.p, s: file.s, n: basename(file.p), kind: 'file' as const };
            const isSelected = selected.has(file.p);
            return (
              <button className={`data-list-row file-row${isSelected ? ' row-selected' : ''}`} type="button" key={file.p} onClick={() => onSelect(item)}>
                <span className={`list-rank rank-${index}`}><CategoryArtwork id={category?.id || 'other'} className="row-art" /></span>
                <span className="data-row-copy"><b>{basename(file.p)}</b><small>{shortPath(displayPath(dirname(file.p)))}</small></span>
                <span className="data-row-size">{formatBytes(file.s)}</span><span className={`row-check${isSelected ? ' checked' : ''}`} aria-hidden="true">{isSelected ? <ShieldCheck size={14} /> : null}</span>
              </button>
            );
          })}
          {!summary.top.length && <p className="empty-report">No large files found.</p>}
          <button type="button" className="panel-footer-action" onClick={() => onNavigate('files')}>Browse largest files <ArrowRight size={14} /></button>
        </article>
      </section>

      <section className="coverage-note">
        <span className="coverage-icon"><ShieldCheck size={19} /></span>
        <div>
          <h2>{wholeScan && summary.errors === 0 ? 'Your scan accounts for nearly all used space.' : 'A scan only sees what your system can read.'}</h2>
          <p>
            {summary.errors > 0
              ? `${formatCount(summary.errors)} item${summary.errors === 1 ? '' : 's'} could not be read. You may need to grant additional permissions and scan again.`
              : `SpaceScope will not delete protected locations or anything outside the folder you scanned. ${disk && !wholeScan ? `This scan covers ${formatBytes(summary.bytes)} of ${formatBytes(disk.used)} used on the drive.` : 'Review every item before cleanup.'}`}
          </p>
        </div>
        <span className="coverage-mark"><ShieldCheck size={16} /> Protected</span>
      </section>
    </div>
  );
}
