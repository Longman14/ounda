'use client';

import { Search, SquareArrowOutUpRight } from 'lucide-react';
import { CategoryArtwork } from '@/components/dashboard/category-artwork';
import type { SelectedItem, SummaryData } from '@/lib/types';
import { basename, dirname, displayPath, formatBytes, formatCount, formatPercent, timeAgo, megabytes, shortPath } from '@/lib/format';

interface FileFilter {
  category: string;
  minMb: number;
  ageMonths: number;
  query: string;
  limit: number;
}

export function LargestFilesView({
  summary,
  filter,
  onFilterChange,
  onSelect,
  onReveal,
  onSelectAll,
  selected,
}: {
  summary: SummaryData;
  filter: FileFilter;
  onFilterChange: (filter: FileFilter) => void;
  onSelect: (item: SelectedItem) => void;
  onReveal: (path: string) => void;
  onSelectAll: () => void;
  selected: Map<string, SelectedItem>;
}) {
  const cutoff = filter.ageMonths ? Date.now() - filter.ageMonths * 30.44 * 86_400_000 : 0;
  const query = filter.query.trim().toLowerCase();
  const files = summary.top.filter((file) => (
    file.s >= megabytes(filter.minMb) &&
    (filter.category === 'all' || summary.categories[file.c]?.id === filter.category) &&
    (!cutoff || file.m < cutoff) &&
    (!query || file.p.toLowerCase().includes(query))
  ));
  const shown = files.slice(0, filter.limit);
  const totalBytes = files.reduce((total, file) => total + file.s, 0);

  return (
    <section className="largest-view">
      <div className="largest-summary">
        <div><span>FILTERED FILES</span><b>{formatCount(files.length)}</b></div>
        <div><span>SPACE IN THIS LIST</span><b>{formatBytes(totalBytes)}</b></div>
        <p>These are the largest files found in the scan. Use the filters to narrow the list.</p>
      </div>

      <div className="largest-controls">
        <label className="search-control"><Search size={16} /><input type="search" value={filter.query} onChange={(event) => onFilterChange({ ...filter, query: event.target.value, limit: 100 })} placeholder="Search file name or path…" aria-label="Search files by name or path" /></label>
        <label className="filter-control"><span>MIN SIZE</span><select value={filter.minMb} onChange={(event) => onFilterChange({ ...filter, minMb: Number(event.target.value), limit: 100 })}>{[10, 25, 50, 100, 250, 500, 1024].map((size) => <option value={size} key={size}>{size >= 1024 ? '1 GB+' : `${size} MB+`}</option>)}</select></label>
        <label className="filter-control"><span>FILE AGE</span><select value={filter.ageMonths} onChange={(event) => onFilterChange({ ...filter, ageMonths: Number(event.target.value), limit: 100 })}><option value={0}>Any age</option><option value={3}>Older than 3 months</option><option value={6}>Older than 6 months</option><option value={12}>Older than 1 year</option><option value={24}>Older than 2 years</option></select></label>
        <button type="button" className="button button-soft button-small" disabled={!shown.length} onClick={onSelectAll}>Select shown</button>
      </div>

      <div className="category-filters" aria-label="Filter by file type">
        <button className={`filter-chip${filter.category === 'all' ? ' is-active' : ''}`} type="button" onClick={() => onFilterChange({ ...filter, category: 'all', limit: 100 })}>All types</button>
        {summary.categories.filter((category) => category.size > 0).map((category) => (
          <button className={`filter-chip${filter.category === category.id ? ' is-active' : ''}`} type="button" key={category.id} onClick={() => onFilterChange({ ...filter, category: category.id, limit: 100 })}>
            <i style={{ backgroundColor: category.color }} />{category.name}
          </button>
        ))}
      </div>

      <div className="file-list-panel">
        <div className="file-table largest-table">
          <div className="file-table-head"><span /><span>FILE</span><span>TYPE</span><span>MODIFIED</span><span>SIZE</span><span /></div>
          {shown.map((file) => {
            const category = summary.categories[file.c];
            const chosen = selected.has(file.p);
            return (
              <div className={`file-table-row${chosen ? ' row-selected' : ''}`} key={file.p}>
                <button className={`row-check${chosen ? ' checked' : ''}`} type="button" aria-label={`Select ${basename(file.p)}`} onClick={() => onSelect({ p: file.p, s: file.s, n: basename(file.p), kind: 'file' })}>{chosen ? <span>✓</span> : null}</button>
                <div className="file-name-cell"><CategoryArtwork id={category?.id || 'other'} className="row-art" /><div><b>{basename(file.p)}</b><small title={file.p}>{shortPath(displayPath(dirname(file.p)), 72)}</small></div></div>
                <div className="file-type-cell"><i style={{ backgroundColor: category?.color }} />{category?.name || 'Other'}</div>
                <span className="file-date-cell" title={new Date(file.m).toLocaleString()}>{timeAgo(file.m)}</span>
                <b className="file-size-cell">{formatBytes(file.s)}</b>
                <button type="button" className="icon-link file-reveal" aria-label={`Show ${basename(file.p)} in file manager`} onClick={() => onReveal(file.p)}><SquareArrowOutUpRight size={14} /></button>
              </div>
            );
          })}
          {!shown.length && <div className="empty-report table-empty"><Search size={20} /><b>No files match those filters.</b><span>Try a smaller minimum size or a different search.</span></div>}
        </div>
        {files.length > shown.length && <div className="show-more-row"><span>Showing {formatCount(shown.length)} of {formatCount(files.length)}</span><button type="button" className="button button-soft" onClick={() => onFilterChange({ ...filter, limit: filter.limit + 100 })}>Show more</button></div>}
      </div>
      <p className="largest-footnote">The list shows up to 4,000 of the largest scanned files. Percentages are measured against the scanned folder.</p>
    </section>
  );
}
