'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Check,
  CircleHelp,
  Folder,
  FolderOpen,
  HardDrive,
  Home,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { Brand } from '@/components/brand-mark';
import { api } from '@/lib/api';
import { formatBytes, formatPercent, scanEstimate } from '@/lib/format';
import type { BootData, DiskStats, FolderListing } from '@/lib/types';

export function ScanSetup() {
  const [boot, setBoot] = useState<BootData | null>(null);
  const [root, setRoot] = useState('');
  const [browseOpen, setBrowseOpen] = useState(false);
  const [browsePath, setBrowsePath] = useState('');
  const [browseData, setBrowseData] = useState<FolderListing | null>(null);
  const [browseLoading, setBrowseLoading] = useState(false);
  const [browseError, setBrowseError] = useState('');
  const [pathHelpOpen, setPathHelpOpen] = useState(false);
  const [disk, setDisk] = useState<DiskStats | null>(null);
  const [diskError, setDiskError] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const pathHelpDialog = useRef<HTMLDialogElement>(null);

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
    if (!browseOpen || !browsePath) return;
    let active = true;
    setBrowseLoading(true);
    setBrowseError('');
    api<FolderListing>(`/api/browse?path=${encodeURIComponent(browsePath)}`)
      .then((data) => { if (active) setBrowseData(data); })
      .catch((reason: unknown) => {
        if (!active) return;
        setBrowseData(null);
        setBrowseError(reason instanceof Error ? reason.message : 'Could not browse this folder.');
      })
      .finally(() => { if (active) setBrowseLoading(false); });
    return () => { active = false; };
  }, [browseOpen, browsePath]);

  useEffect(() => {
    const dialog = pathHelpDialog.current;
    if (!dialog) return;
    if (pathHelpOpen && !dialog.open) dialog.showModal();
    else if (!pathHelpOpen && dialog.open) dialog.close();
  }, [pathHelpOpen]);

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

  function openFolderBrowser() {
    if (!boot) return;
    setBrowsePath(root.trim() || boot.roots.home);
    setBrowseOpen(true);
  }

  function chooseBrowseFolder() {
    if (!browseData) return;
    setRoot(browseData.path);
    setBrowseOpen(false);
    setError('');
  }

  const percentUsed = disk ? Math.round(formatPercent(disk.used, disk.total)) : 0;
  const permissionNote = boot?.platform === 'darwin'
    ? 'For a full-disk scan, give Terminal Full Disk Access in System Settings.'
    : boot?.platform === 'win32'
      ? 'For a full-drive scan, run this app from an Administrator terminal.'
      : 'For system folders, use sudo—or start with your home folder.';
  const pathHelp = boot?.platform === 'win32'
    ? 'Open the folder in File Explorer, press Ctrl+L, then Ctrl+C. Paste the copied path into Folder path.'
    : boot?.platform === 'darwin'
      ? 'In Finder, select the folder and press Option+Command+C to copy its path. Paste it into Folder path.'
      : 'Open the folder in your file manager, press Ctrl+L to show its location, then copy and paste the path into Folder path.';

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
          <div className="path-picker-row">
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
            <button
              type="button"
              className="button button-soft"
              onClick={openFolderBrowser}
              disabled={loading || starting || !boot}
              aria-expanded={browseOpen}
              aria-controls="folder-browser"
            >
              <FolderOpen size={16} /> Browse folders
            </button>
          </div>
          <button type="button" className="text-button path-help-trigger" onClick={() => setPathHelpOpen(true)}>
            <CircleHelp size={14} /> How do I find a folder path?
          </button>

          <dialog
  ref={pathHelpDialog}
  className="folder-path-dialog"
  aria-labelledby="folder-path-dialog-title"
  aria-describedby="folder-path-dialog-description"
  onClose={() => setPathHelpOpen(false)}
  onClick={(event) => {
    if (event.target === event.currentTarget) pathHelpDialog.current?.close();
  }}
>
  <div className="folder-path-dialog-heading">
    <div>
      <h2 id="folder-path-dialog-title">Find a folder path</h2>
      <p id="folder-path-dialog-description">
        This is a local folder path (like <code>C:\Users\You\Documents\Projects</code>), not a website URL.
      </p>
    </div>
    <button type="button" className="text-button" onClick={() => pathHelpDialog.current?.close()}>
      Close
    </button>
  </div>

  <div className="folder-path-instructions">
    <h3>On Windows (File Explorer)</h3>
    <ol>
      <li>Open <b>File Explorer</b> (press <kbd>Win</kbd> + <kbd>E</kbd>).</li>
      <li>Browse to the folder you want to use. Open it so you can see its contents.</li>
      <li>
        Click an empty space in the <b>address bar</b> at the top (or press <kbd>Ctrl</kbd> + <kbd>L</kbd>).
        The full path will appear as text and be highlighted.
      </li>
      <li>Press <kbd>Ctrl</kbd> + <kbd>C</kbd> to copy it.</li>
      <li>Come back here and paste it into the folder path field with <kbd>Ctrl</kbd> + <kbd>V</kbd>.</li>
    </ol>
    <p>
      <b>Shortcut:</b> hold <kbd>Shift</kbd>, right-click the folder, and choose <b>Copy as path</b>.
      In Windows 11 you can also right-click the folder and choose <b>Copy as path</b> directly
      (or press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>C</kbd>).
    </p>
    <p className="folder-path-note">
      Copy as path wraps the path in quotation marks (e.g. <code>"C:\Users\You\Projects"</code>).
      If the field doesn't accept it, delete the quotes after pasting.
    </p>
  </div>

  <p className="folder-path-alternative">
    Or use <b>Browse folders</b> to choose a location here.
  </p>
  <div className="folder-path-dialog-actions">
    <button type="button" className="button button-primary" onClick={() => pathHelpDialog.current?.close()}>
      Got it
    </button>
  </div>
</dialog>
          {browseOpen && (
            <section id="folder-browser" className="folder-browser" aria-label="Browse folders">
              <div className="folder-browser-heading">
                <div>
                  <b>Select a folder</b>
                  <p>Browse folders on this computer.</p>
                </div>
                <button type="button" className="text-button" onClick={() => setBrowseOpen(false)}>Close</button>
              </div>
              <div className="folder-browser-current">
                <button
                  type="button"
                  className="button button-soft button-small"
                  onClick={() => { if (browseData?.parentPath) setBrowsePath(browseData.parentPath); }}
                  disabled={browseLoading || !browseData?.parentPath}
                  aria-label="Go to parent folder"
                >
                  <ArrowLeft size={14} />
                </button>
                <code title={browseData?.path || browsePath}>{browseData?.path || browsePath}</code>
              </div>
              {browseLoading ? (
                <p className="folder-browser-message" role="status"><LoaderCircle className="spin" size={15} /> Loading folders…</p>
              ) : browseError ? (
                <div className="folder-browser-error" role="alert">
                  <span>{browseError}</span>
                  <button type="button" className="text-button" onClick={() => setBrowsePath(boot?.roots.home || '')}>Go to home folder</button>
                </div>
              ) : (
                <>
                  <div className="folder-browser-list" aria-label="Subfolders">
                    {browseData?.directories.length ? browseData.directories.map((directory) => (
                      <button
                        key={directory.path}
                        type="button"
                        className="folder-browser-item"
                        onClick={() => setBrowsePath(directory.path)}
                      >
                        <Folder size={16} />
                        <span>{directory.name}</span>
                        <ChevronRight size={15} />
                      </button>
                    )) : <p className="folder-browser-message">No subfolders in this location.</p>}
                  </div>
                  <div className="folder-browser-footer">
                    <span>Choose this location or open a subfolder.</span>
                    <button type="button" className="button button-primary button-small" onClick={chooseBrowseFolder}>
                      Use this folder
                    </button>
                  </div>
                </>
              )}
            </section>
          )}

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
