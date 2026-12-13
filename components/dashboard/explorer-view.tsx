'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  ExternalLink,
  File,
  Folder,
  Home,
} from 'lucide-react';
import { CategoryArtwork } from '@/components/dashboard/category-artwork';
import { formatBytes, formatCount, formatPercent, formatDate, timeAgo, displayPath, basename } from '@/lib/format';
import type { DirectoryData, SelectedItem, SummaryData, TreeItem } from '@/lib/types';

interface Tile {
  item: TreemapItem;
  x: number;
  y: number;
  w: number;
  h: number;
}

type TreemapItem = TreeItem | { t: 'o'; n: string; s: number; c: number; p: '' };

function worst(row: { area: number }[], side: number): number {
  const sum = row.reduce((total, item) => total + item.area, 0);
  const max = Math.max(...row.map((item) => item.area));
  const min = Math.min(...row.map((item) => item.area));
  return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
}

function layoutTiles(items: TreemapItem[], width: number, height: number): Tile[] {
  const total = items.reduce((sum, item) => sum + item.s, 0);
  if (!total || !width || !height) return [];
  let rest = items.map((item) => ({ item, area: (item.s / total) * width * height }));
  let x = 0;
  let y = 0;
  let w = width;
  let h = height;
  const result: Tile[] = [];

  while (rest.length) {
    const side = Math.min(w, h);
    let row = [rest[0]];
    let index = 1;
    while (index < rest.length) {
      const next = [...row, rest[index]];
      if (worst(next, side) <= worst(row, side)) {
        row = next;
        index += 1;
      } else break;
    }

    const rowArea = row.reduce((sum, item) => sum + item.area, 0);
    if (w >= h) {
      const rowWidth = rowArea / h;
      let nextY = y;
      for (const tile of row) {
        const tileHeight = tile.area / rowWidth;
        result.push({ item: tile.item, x, y: nextY, w: rowWidth, h: tileHeight });
        nextY += tileHeight;
      }
      x += rowWidth;
      w -= rowWidth;
    } else {
      const rowHeight = rowArea / w;
      let nextX = x;
      for (const tile of row) {
        const tileWidth = tile.area / rowHeight;
        result.push({ item: tile.item, x: nextX, y, w: tileWidth, h: rowHeight });
        nextX += tileWidth;
      }
      y += rowHeight;
      h -= rowHeight;
    }
    rest = rest.slice(row.length);
  }
  return result;
}

function Treemap({
  directory,
  summary,
  selected,
  onOpen,
  onSelect,
}: {
  directory: DirectoryData;
  summary: SummaryData;
  selected: Map<string, SelectedItem>;
  onOpen: (path: string) => void;
  onSelect: (item: SelectedItem) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setDimensions({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const tiles = useMemo(() => {
    const visible = directory.items.filter((item) => item.s > 0).slice(0, 60);
    const shown = visible.reduce((sum, item) => sum + item.s, 0);
    const extra = Math.max(0, directory.size - shown);
    const data: TreemapItem[] = [...visible];
    if (extra > 0) data.push({ t: 'o', n: 'Smaller items', p: '', s: extra, c: 9 });
    return layoutTiles(data, dimensions.width, dimensions.height);
  }, [directory, dimensions]);

  return (
    <div className="treemap-canvas" ref={containerRef} aria-label="Treemap sized by file and folder sizes">
      {tiles.map((tile, index) => {
        const item = tile.item;
        const isFolder = item.t === 'd';
        const isFile = item.t === 'f';
        const category = summary.categories[item.c];
        const isSelected = selected.has(item.p);
        const visibleName = tile.w > 72 && tile.h > 35;
        const visibleSize = tile.w > 92 && tile.h > 58;
        const style = {
          left: `${(tile.x / dimensions.width) * 100}%`,
          top: `${(tile.y / dimensions.height) * 100}%`,
          width: `${(tile.w / dimensions.width) * 100}%`,
          height: `${(tile.h / dimensions.height) * 100}%`,
          '--tile-color': category?.color || '#64706a',
        } as CSSProperties;
        return (
          <button
            type="button"
            className={`treemap-tile${isFolder ? ' tile-folder' : ''}${isSelected ? ' tile-selected' : ''}`}
            style={style}
            aria-label={`${item.n}, ${formatBytes(item.s)}${isFolder ? ', open folder' : isFile ? ', select file' : ''}`}
            key={item.p || `other-${index}`}
            title={`${item.n} · ${formatBytes(item.s)}${isFolder ? ' · open folder' : isFile ? ' · select file' : ''}`}
            onClick={() => {
              if (isFolder) onOpen(item.p);
              else if (isFile) onSelect({ p: item.p, s: item.s, n: item.n, kind: 'file' });
            }}
          >
            {visibleName && <b>{item.n}</b>}
            {visibleSize && <span>{formatBytes(item.s)}</span>}
          </button>
        );
      })}
      {!directory.size && <div className="treemap-empty">Nothing sizeable in this folder.</div>}
    </div>
  );
}

export function ExplorerView({
  summary,
  directory,
  onOpen,
  onSelect,
  onReveal,
  selected,
}: {
  summary: SummaryData;
  directory: DirectoryData;
  onOpen: (path: string) => void;
  onSelect: (item: SelectedItem) => void;
  onReveal: (path: string) => void;
  selected: Map<string, SelectedItem>;
}) {
  const root = summary.root;
  const rootPath = directory.path;
  const relative = rootPath === root ? [] : rootPath.slice(root.length).split(/[\\/]/).filter(Boolean);
  const crumbs: { label: string; path: string }[] = [{ label: basename(root) || root, path: root }];
  let accumulated = root;
  for (const segment of relative) {
    accumulated = accumulated.endsWith(summary.root.includes('\\') ? '\\' : '/') ? accumulated + segment : accumulated + (summary.root.includes('\\') ? '\\' : '/') + segment;
    crumbs.push({ label: segment, path: accumulated });
  }
  const rows = [...directory.items];
  if (directory.other.s > 0) {
    rows.push({ t: 'f', n: `${formatCount(directory.other.c)} smaller items`, p: '', s: directory.other.s, c: 9 });
  }
  const maximum = Math.max(1, ...rows.map((row) => row.s));
  const totalCategoryBytes = directory.cat.reduce((sum, size) => sum + size, 0) || 1;

  return (
    <div className="explorer-view">
      <div className="explorer-context">
        <div className="breadcrumbs" aria-label="Folder path">
          {crumbs.map((crumb, index) => (
            <span className="breadcrumb-piece" key={`${crumb.path}-${index}`}>
              {index > 0 && <ChevronRight size={14} />}
              <button type="button" onClick={() => onOpen(crumb.path)} aria-current={index === crumbs.length - 1 ? 'location' : undefined}>
                {index === 0 && <Home size={13} />}{crumb.label}
              </button>
            </span>
          ))}
        </div>
        <div className="explorer-location-stat"><b>{formatBytes(directory.size)}</b><span>{formatCount(directory.files)} files</span></div>
      </div>

      <section className="treemap-section">
        <div className="treemap-section-heading"><div><h2>Space by item</h2><p>Each tile is sized by its storage footprint.</p></div><span className="treemap-hint">Select a file · Open a folder</span></div>
        <Treemap directory={directory} summary={summary} selected={selected} onOpen={onOpen} onSelect={onSelect} />
        <div className="treemap-legend">
          {summary.categories.map((category, index) => category.size > 0 && directory.cat[index] > 0 && (
            <span key={category.id}><i style={{ backgroundColor: category.color }} />{category.name}</span>
          ))}
          <span><i className="legend-folder" />Folders</span>
        </div>
      </section>

      <section className="explorer-list">
        <div className="table-section-heading"><div><h2>Contents</h2><p>Largest items first</p></div><span>{formatCount(rows.length)} items</span></div>
        <div className="file-table explorer-table">
          <div className="file-table-head"><span /><span>NAME</span><span>SHARE</span><span>SIZE</span><span>%</span><span /></div>
          {rows.length ? rows.map((item) => {
            const isOther = item.p === '';
            const category = summary.categories[item.c];
            const chosen = !isOther && selected.has(item.p);
            return (
              <div className={`file-table-row${chosen ? ' row-selected' : ''}${isOther ? ' row-other' : ''}`} key={item.p || item.n}>
                <button className={`row-check${chosen ? ' checked' : ''}`} type="button" disabled={isOther} onClick={() => onSelect({ p: item.p, s: item.s, n: item.n, kind: item.t === 'd' ? 'dir' : 'file' })} aria-label={`Select ${item.n}`}>
                  {chosen ? <span>✓</span> : null}
                </button>
                <div className="file-name-cell">
                  <CategoryArtwork id={category?.id || 'other'} className="row-art" />
                  <div><b>{item.n}</b><small>{item.t === 'd' && !isOther ? `${formatCount(item.f || 0)} files · folder` : item.m ? `${formatDate(item.m)} · ${timeAgo(item.m)}` : isOther ? 'Smaller items not listed individually' : 'File'}</small></div>
                </div>
                <div className="share-cell"><span className="share-track"><i style={{ width: `${Math.min(100, (item.s / maximum) * 100)}%`, background: category?.color || '#64706a' }} /></span></div>
                <b className="file-size-cell">{formatBytes(item.s)}</b>
                <span className="file-percent-cell">{formatPercent(item.s, directory.size)}%</span>
                <div className="file-row-actions">
                  {item.t === 'd' && !isOther && <button className="icon-link" type="button" aria-label={`Open ${item.n}`} onClick={() => onOpen(item.p)}><ArrowUpRight size={15} /></button>}
                  {!isOther && <button className="icon-link" type="button" aria-label={`Show ${item.n} in file manager`} onClick={() => onReveal(item.p)}><ExternalLink size={14} /></button>}
                </div>
              </div>
            );
          }) : <div className="empty-report table-empty"><Folder size={21} /><b>This folder is empty.</b></div>}
        </div>
        <div className="explorer-list-footer">
          <span><Folder size={14} /> {formatBytes(totalCategoryBytes)} categorized</span>
          <span><File size={14} /> Select files to review for cleanup</span>
        </div>
      </section>
    </div>
  );
}
