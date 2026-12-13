'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowUpRight, LoaderCircle, Menu, RefreshCw, ShieldCheck } from 'lucide-react';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { DashboardSidebar, type DashboardView } from '@/components/dashboard/sidebar';
import { OverviewView } from '@/components/dashboard/overview-view';
import { ExplorerView } from '@/components/dashboard/explorer-view';
import { LargestFilesView } from '@/components/dashboard/largest-files-view';
import { SpaceHogsView } from '@/components/dashboard/space-hogs-view';
import { DuplicatesView } from '@/components/dashboard/duplicates-view';
import { SelectionBar } from '@/components/dashboard/selection-bar';
import { DeleteDialog } from '@/components/dashboard/delete-dialog';
import { api } from '@/lib/api';
import { basename } from '@/lib/format';
import type {
  BootData,
  DeleteResponse,
  DirectoryData,
  DuplicateStatus,
  ScanStatus,
  SelectedItem,
  SummaryData,
} from '@/lib/types';

const headings: Record<DashboardView, { title: string; description: string }> = {
  overview: { title: 'Overview', description: 'A clear picture of where your storage went.' },
  explorer: { title: 'Explorer', description: 'Move through your folders and see what lives inside.' },
  files: { title: 'Largest files', description: 'Find the biggest individual files, then filter down.' },
  hogs: { title: 'Space hogs', description: 'Review caches and build folders that may be safe to clear.' },
  duplicates: { title: 'Duplicates', description: 'Compare identical copies and decide what to keep.' },
};

function pruneSelection(items: SelectedItem[], separator: string): SelectedItem[] {
  const paths = items.map((item) => item.p.toLowerCase());
  return items.filter((item) => {
    const ownPath = item.p.toLowerCase();
    return !paths.some((parent) => {
      if (parent === ownPath) return false;
      const parentWithSeparator = parent.endsWith(separator) ? parent : parent + separator;
      return ownPath.startsWith(parentWithSeparator);
    });
  });
}

export function Dashboard() {
  const [boot, setBoot] = useState<BootData | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [directory, setDirectory] = useState<DirectoryData | null>(null);
  const [view, setView] = useState<DashboardView>('overview');
  const [selected, setSelected] = useState<Map<string, SelectedItem>>(() => new Map());
  const [duplicates, setDuplicates] = useState<DuplicateStatus | null>(null);
  const [filter, setFilter] = useState({ category: 'all', minMb: 50, ageMonths: 0, query: '', limit: 100 });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);

  const loadSummary = useCallback(async () => {
    const nextSummary = await api<SummaryData>('/api/summary');
    setSummary(nextSummary);
    try {
      setDirectory(await api<DirectoryData>(`/api/node?path=${encodeURIComponent(nextSummary.root)}`));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load the folder explorer.');
    }
    return nextSummary;
  }, []);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const [nextBoot, status] = await Promise.all([
          api<BootData>('/api/boot'),
          api<ScanStatus>('/api/status'),
        ]);
        if (!active) return;
        setBoot(nextBoot);
        if (status.state === 'scanning') {
          window.location.replace('/scanning');
          return;
        }
        if (status.state !== 'done') {
          window.location.replace('/scan');
          return;
        }
        await loadSummary();
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load the scan results.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, [loadSummary]);

  useEffect(() => {
    if (view !== 'duplicates' || (duplicates && duplicates.state !== 'running')) return;
    let active = true;
    const check = async () => {
      try {
        const result = await api<DuplicateStatus>('/api/duplicates');
        if (active) setDuplicates(result);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load duplicate results.');
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 700);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [view, duplicates?.state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const selectedItems = useMemo(
    () => pruneSelection([...selected.values()], boot?.sep || '\\'),
    [selected, boot?.sep],
  );

  function navigate(nextView: DashboardView) {
    setView(nextView);
    setError('');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function rescanCurrentFolder() {
    if (!summary) return;
    setBusy(true);
    setError('');
    try {
      await api('/api/scan', { root: summary.root });
      window.location.assign('/scanning');
    } catch (reason) {
      setBusy(false);
      setError(reason instanceof Error ? reason.message : 'Could not restart the scan.');
    }
  }

  function toggleSelected(item: SelectedItem) {
    setSelected((previous) => {
      const next = new Map(previous);
      if (next.has(item.p)) next.delete(item.p);
      else next.set(item.p, item);
      return next;
    });
  }

  async function openDirectory(path: string) {
    try {
      const result = await api<DirectoryData>(`/api/node?path=${encodeURIComponent(path)}`);
      setDirectory(result);
      setView('explorer');
      setError('');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'That folder is not available in this scan.');
    }
  }

  async function reveal(path: string) {
    try {
      await api('/api/reveal', { path });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not open this item in the file manager.');
    }
  }

  async function beginDuplicateScan() {
    setError('');
    try {
      await api('/api/duplicates/start', {});
      setDuplicates({ state: 'running', phase: 'Starting…', total: 0, done: 0, groups: [] });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not start the duplicate check.');
    }
  }

  async function cancelDuplicateScan() {
    try {
      await api('/api/duplicates/cancel', {});
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not cancel the duplicate check.');
    }
  }

  async function selectSafeItems() {
    if (!summary) return;
    setSelected((previous) => {
      const next = new Map(previous);
      summary.hogs.filter((hog) => hog.level === 'safe').forEach((hog) => {
        next.set(hog.path, {
          p: hog.path,
          s: hog.size,
          n: hog.label,
          kind: 'dir',
          fp: hog.mode === 'contents',
          hog: true,
        });
      });
      return next;
    });
  }

  async function selectAllMatching() {
    if (!summary) return;
    const cutoff = filter.ageMonths ? Date.now() - filter.ageMonths * 30.44 * 86_400_000 : 0;
    const query = filter.query.trim().toLowerCase();
    const matches = summary.top.filter((file) => (
      file.s >= filter.minMb * 1024 ** 2 &&
      (filter.category === 'all' || summary.categories[file.c]?.id === filter.category) &&
      (!cutoff || file.m < cutoff) &&
      (!query || file.p.toLowerCase().includes(query))
    )).slice(0, filter.limit);
    setSelected((previous) => {
      const next = new Map(previous);
      matches.forEach((file) => next.set(file.p, { p: file.p, s: file.s, n: basename(file.p), kind: 'file' }));
      return next;
    });
  }

  async function autoSelectDuplicateCopies() {
    if (!duplicates?.groups) return;
    setSelected((previous) => {
      const next = new Map(previous);
      duplicates.groups.forEach((group) => {
        const oldest = group.files.reduce((keep, file) => file.m < keep.m ? file : keep);
        group.files.filter((file) => file !== oldest).forEach((file) => {
          next.set(file.p, { p: file.p, s: group.size, n: basename(file.p), kind: 'file' });
        });
      });
      return next;
    });
    setToast('Selected extra copies only. Review each set before deleting.');
  }

  async function deleteCompleted(result: DeleteResponse) {
    const removed = result.results
      .filter((item) => item.ok || item.gone || item.partial)
      .map((item) => item.p.toLowerCase());
    setSelected((previous) => {
      const next = new Map(previous);
      for (const path of next.keys()) {
        if (removed.some((parent) => path.toLowerCase() === parent || path.toLowerCase().startsWith(`${parent}${boot?.sep || '\\'}`))) {
          next.delete(path);
        }
      }
      return next;
    });
    if (duplicates?.groups) {
      const nextGroups = duplicates.groups
        .map((group) => {
          const files = group.files.filter((file) => !removed.some((path) => (
            file.p.toLowerCase() === path || file.p.toLowerCase().startsWith(`${path}${boot?.sep || '\\'}`)
          )));
          return { ...group, files, wasted: group.size * Math.max(0, files.length - 1) };
        })
        .filter((group) => group.files.length > 1);
      setDuplicates({ ...duplicates, groups: nextGroups });
    }
    try {
      const nextSummary = await loadSummary();
      if (directory) {
        try {
          setDirectory(await api<DirectoryData>(`/api/node?path=${encodeURIComponent(directory.path)}`));
        } catch {
          setDirectory(await api<DirectoryData>(`/api/node?path=${encodeURIComponent(nextSummary.root)}`));
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Items were removed, but the updated report could not be loaded.');
    }
    setBusy(false);
  }

  if (loading) {
    return <main className="app-loading"><LoaderCircle className="spin" size={24} /><span>Loading your scan…</span></main>;
  }

  if (!summary || !boot) {
    return (
      <main className="app-loading app-loading-error">
        <AlertCircle size={24} />
        <h1>Couldn’t open this report.</h1>
        <p>{error || 'Start a scan to create a report on this device.'}</p>
        <a className="button button-primary" href="/scan">Go to scan setup <ArrowUpRight size={16} /></a>
      </main>
    );
  }

  const heading = headings[view];

  return (
    <SidebarProvider>
      <DashboardSidebar summary={summary} view={view} onNavigate={navigate} />
      <SidebarInset>
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb">
            <SidebarTrigger><Menu size={19} /></SidebarTrigger>
            <span>Storage report</span><span className="breadcrumb-divider">/</span><b>{heading.title}</b>
          </div>
          <div className="topbar-actions">
            <span className="secure-label"><ShieldCheck size={14} /> Local only</span>
            <button type="button" className="button button-soft button-small" onClick={() => void rescanCurrentFolder()} disabled={busy}>
              <RefreshCw size={14} /> Rescan
            </button>
          </div>
        </header>
        <div className="dashboard-content">
          <div className="dashboard-page-heading">
            <div><h1>{heading.title}</h1><p>{heading.description}</p></div>
            {view === 'overview' && <span className="scan-finished">Scan complete</span>}
          </div>
          {error && <div className="dashboard-alert" role="alert"><AlertCircle size={17} /><span>{error}</span><button type="button" onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
          {view === 'overview' && <OverviewView summary={summary} onNavigate={navigate} onOpen={openDirectory} onSelect={toggleSelected} onFilterCategory={(category) => { setFilter((previous) => ({ ...previous, category })); navigate('files'); }} selected={selected} />}
          {view === 'explorer' && directory && <ExplorerView summary={summary} directory={directory} onOpen={openDirectory} onSelect={toggleSelected} onReveal={reveal} selected={selected} />}
          {view === 'files' && <LargestFilesView summary={summary} filter={filter} onFilterChange={setFilter} onSelect={toggleSelected} onReveal={reveal} onSelectAll={selectAllMatching} selected={selected} />}
          {view === 'hogs' && <SpaceHogsView summary={summary} onOpen={openDirectory} onSelect={toggleSelected} onReveal={reveal} onSelectSafe={selectSafeItems} selected={selected} />}
          {view === 'duplicates' && <DuplicatesView status={duplicates} selected={selected} onSelect={toggleSelected} onReveal={reveal} onStart={beginDuplicateScan} onCancel={cancelDuplicateScan} onSelectExtras={autoSelectDuplicateCopies} />}
          <footer className="dashboard-footer"><span><ShieldCheck size={14} /> This report stays on your device.</span><span>Scanned {summary.root}</span></footer>
        </div>
        <SelectionBar items={selectedItems} onClear={() => setSelected(new Map())} onReview={() => setDialogOpen(true)} />
        {dialogOpen && (
          <DeleteDialog
            items={selectedItems}
            groups={duplicates?.groups || []}
            platform={boot.platform}
            busy={busy}
            onBusyChange={setBusy}
            onClose={() => setDialogOpen(false)}
            onComplete={deleteCompleted}
          />
        )}
        {toast && <div className="toast-message" role="status">{toast}</div>}
      </SidebarInset>
    </SidebarProvider>
  );
}
