'use client';

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  HardDrive,
  Home,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { Brand } from '@/components/brand-mark';
import { api } from '@/lib/api';
import { formatBytes, formatPercent, scanEstimate } from '@/lib/format';
import type { BootData, DiskStats } from '@/lib/types';

export function ScanSetup() {
  const [boot, setBoot] = useState<BootData | null>(null);
  const [root, setRoot] = useState('');
  const [disk, setDisk] = useState<DiskStats | null>(null);
  const [diskError, setDiskError] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api<BootData>('/api/boot')
      .then((data) => {
        if (!active) return;
        setBoot(data);
        setRoot(data.preset || data.roots.home);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not connect to the local scanner.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!root || !boot) return;
    let active = true;
    setDiskError('');
    api<{ disk: DiskStats | null }>(`/api/disk?path=${encodeURIComponent(root)}`)
      .then(({ disk: nextDisk }) => { if (active) setDisk(nextDisk); })
      .catch((reason: unknown) => {
        if (!active) return;
        setDisk(null);
        setDiskError(reason instanceof Error ? reason.message : 'Drive capacity is unavailable; the scan can still run.');
      });
    return () => { active = false; };
  }, [root, boot]);

  async function beginScan() {
    if (!root.trim() || starting) return;
    setError('');
    setStarting(true);
    try {
      await api('/api/scan', { root: root.trim() });
      window.location.assign('/scanning');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The scan could not be started.');
      setStarting(false);
    }
  }

  const percentUsed = disk ? Math.round(formatPercent(disk.used, disk.total)) : 0;
  const permissionNote = boot?.platform === 'darwin'
    ? 'For a full-disk scan, give Terminal Full Disk Access in System Settings.'
    : boot?.platform === 'win32'
      ? 'For a full-drive scan, run this app from an Administrator terminal.'
      : 'For system folders, use sudo—or start with your home folder.';

  return (
    <main className="setup-shell">
      <header className="setup-nav">
        <Brand compact />
        <a href="/" className="back-link"><ArrowLeft size={16} /> Back to overview</a>
      </header>

      <div className="setup-content">
        <div className="setup-intro">
          <h1>Where should we look?</h1>
          <p>Choose a folder or scan the whole drive. Your files stay on this computer.</p>
        </div>

        <section className="setup-panel" aria-labelledby="scan-path-heading">
          <div className="setup-panel-heading">
            <div className="setup-panel-icon"><HardDrive size={20} /></div>
            <div>
              <h2 id="scan-path-heading">Choose a location</h2>
              <p>Type or select a folder path to inspect.</p>
            </div>
          </div>

          <label className="field-label" htmlFor="scan-root">Folder path</label>
          <input
            id="scan-root"
            className="path-input"
            type="text"
            value={root}
            onChange={(event) => setRoot(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') void beginScan(); }}
            placeholder={loading ? 'Loading your home folder…' : 'Enter a folder path'}
            autoComplete="off"
            spellCheck={false}
            disabled={loading || starting}
          />

          {boot && (
            <div className="root-choices" aria-label="Suggested scan locations">
              <button
                type="button"
                className={`root-choice${root === boot.roots.home ? ' is-selected' : ''}`}
                onClick={() => setRoot(boot.roots.home)}
              >
                <Home size={16} /><span><b>Home folder</b><small>Your personal files</small></span>
                {root === boot.roots.home && <Check size={15} />}
              </button>
              <button
                type="button"
                className={`root-choice${root === boot.roots.disk ? ' is-selected' : ''}`}
                onClick={() => setRoot(boot.roots.disk)}
              >
                <HardDrive size={16} /><span><b>Whole drive</b><small>Most complete picture</small></span>
                {root === boot.roots.disk && <Check size={15} />}
              </button>
            </div>
          )}

          {disk && (
            <div className="disk-preview" aria-live="polite">
              <div className="disk-preview-heading">
                <span>Drive capacity</span>
                <b>{formatBytes(disk.total)}</b>
              </div>
              <div className="disk-track" aria-label={`${percentUsed}% used`}>
                <span style={{ width: `${percentUsed}%` }} />
              </div>
              <div className="disk-preview-foot">
                <span>{formatBytes(disk.used)} used</span>
                <span>{formatBytes(disk.free)} free</span>
              </div>
            </div>
          )}
          {diskError && <p className="disk-preview-error" role="status">{diskError} You can still start a scan.</p>}

          <div className="scan-estimate">
            <span className="estimate-icon"><CircleHelp size={17} /></span>
            <span><b>{disk ? scanEstimate(disk.total) : 'A larger disk may take a couple of minutes'}</b>
              <small>Rough guide only—file count, drive speed, and permissions also affect scan time.</small>
            </span>
          </div>

          {error && <div className="inline-error" role="alert">{error}</div>}

          <div className="setup-actions">
            <span className="local-assurance"><LockKeyhole size={15} /> Scanning happens locally</span>
            <button type="button" className="button button-primary" onClick={() => void beginScan()} disabled={loading || starting || !root.trim()}>
              {starting ? <><LoaderCircle className="spin" size={17} /> Starting…</> : <>Start scan <ArrowRight size={17} /></>}
            </button>
          </div>
        </section>

        <div className="permission-note"><ShieldCheck size={17} /><span>{permissionNote}</span></div>
      </div>
    </main>
  );
}
