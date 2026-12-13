'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CircleAlert,
  LoaderCircle,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { basename, displayPath, formatBytes, shortPath } from '@/lib/format';
import type { DeleteResponse, DuplicateGroup, SelectedItem } from '@/lib/types';

type DeleteMode = 'trash' | 'permanent';

export function DeleteDialog({
  items,
  groups,
  platform,
  busy,
  onBusyChange,
  onClose,
  onComplete,
}: {
  items: SelectedItem[];
  groups: DuplicateGroup[];
  platform: string;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onClose: () => void;
  onComplete: (response: DeleteResponse) => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const allPermanent = items.length > 0 && items.every((item) => item.fp);
  const [mode, setMode] = useState<DeleteMode>(allPermanent ? 'permanent' : 'trash');
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<DeleteResponse | null>(null);
  const [error, setError] = useState('');
  const total = useMemo(() => items.reduce((sum, item) => sum + item.s, 0), [items]);
  const paths = new Set(items.map((item) => item.p.toLowerCase()));
  const completeDuplicateSets = groups.filter((group) => group.files.length > 1 && group.files.every((file) => paths.has(file.p.toLowerCase()))).length;
  const permanentItems = items.filter((item) => item.fp).length;
  const requiresDeleteWord = mode === 'permanent' && !allPermanent;
  const canDelete = !busy && (!requiresDeleteWord || typed === 'DELETE');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);

  async function submit() {
    if (!canDelete || result) return;
    setError('');
    onBusyChange(true);
    try {
      const response = await api<DeleteResponse>('/api/delete', {
        paths: items.map((item) => item.p),
        mode,
      });
      setResult(response);
      await onComplete(response);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The selected items could not be removed.');
      onBusyChange(false);
    }
  }

  function close() {
    if (busy) return;
    onClose();
  }

  const succeeded = result?.results.filter((item) => item.ok || item.gone) || [];
  const failed = result?.results.filter((item) => !item.ok && !item.gone) || [];
  const freed = result?.results.reduce((sum, item) => sum + (item.ok || item.partial ? item.freed || 0 : 0), 0) || 0;
  const sentToTrash = result?.results.some((item) => item.ok && item.effective === 'trash');

  return (
    <dialog
      className="delete-dialog"
      ref={dialogRef}
      aria-labelledby="delete-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === dialogRef.current) close(); }}
    >
      <div className="delete-dialog-inner">
        <header className="delete-dialog-header">
          <span className={`delete-dialog-symbol${result ? ' is-done' : ''}`}>{result ? <Check size={21} /> : <Trash2 size={20} />}</span>
          <div><h2 id="delete-title">{result ? (failed.length && !succeeded.length ? 'Nothing was removed' : 'Cleanup complete') : `Review ${items.length} item${items.length === 1 ? '' : 's'}`}</h2><p>{result ? 'Here’s what happened to your selection.' : `${formatBytes(total)} selected · review the choices before continuing.`}</p></div>
          <button type="button" className="dialog-close" onClick={close} disabled={busy} aria-label="Close dialog"><X size={18} /></button>
        </header>

        {!result ? (
          <>
            <div className="delete-item-list" aria-label="Items selected for cleanup">
              {items.slice(0, 60).map((item) => (
                <div className="delete-item-row" key={item.p}><span title={item.p}>{displayPath(shortPath(item.p, 72))}</span><b>{formatBytes(item.s)}</b></div>
              ))}
              {items.length > 60 && <p>And {items.length - 60} more items.</p>}
            </div>
            {completeDuplicateSets > 0 && <div className="dialog-notice notice-warning"><AlertTriangle size={17} /><span>You’ve selected every copy in {completeDuplicateSets} duplicate set{completeDuplicateSets === 1 ? '' : 's'}. Keep one version if you still need the file.</span></div>}
            {allPermanent ? (
              <div className="dialog-notice notice-info"><CircleAlert size={17} /><span>These cache or Trash contents are cleared permanently. Moving them to Trash would not free space.</span></div>
            ) : (
              <>
                <div className="delete-mode-label">HOW SHOULD THESE ITEMS BE REMOVED?</div>
                <div className="delete-modes">
                  <button type="button" className={`delete-mode${mode === 'trash' ? ' mode-active' : ''}`} onClick={() => { setMode('trash'); setTyped(''); }}>
                    <span className="mode-radio" />
                    <span><b>Move to {platform === 'win32' ? 'Recycle Bin' : 'Trash'}</b><small>Recoverable. Space returns after you empty it.</small></span>
                    <span className="mode-tag">SAFER</span>
                  </button>
                  <button type="button" className={`delete-mode${mode === 'permanent' ? ' mode-active mode-danger' : ''}`} onClick={() => { setMode('permanent'); setTyped(''); }}>
                    <span className="mode-radio" />
                    <span><b>Delete permanently</b><small>Cannot be undone. Frees space immediately.</small></span>
                    <span className="mode-tag">IRREVERSIBLE</span>
                  </button>
                </div>
                {permanentItems > 0 && <div className="dialog-notice notice-info"><ShieldCheck size={16} /><span>{permanentItems} cache or temporary item{permanentItems === 1 ? '' : 's'} will always be cleared permanently.</span></div>}
                {requiresDeleteWord && <label className="delete-confirm-label">Type <code>DELETE</code> to confirm permanent removal<input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="DELETE" autoComplete="off" spellCheck={false} autoFocus /></label>}
              </>
            )}
            {error && <div className="dialog-error" role="alert"><CircleAlert size={16} />{error}</div>}
            <footer className="delete-dialog-actions"><button type="button" className="button button-soft" onClick={close} disabled={busy}>Cancel</button><button type="button" className="button button-danger" onClick={() => void submit()} disabled={!canDelete}>{busy ? <><LoaderCircle className="spin" size={16} /> Clearing…</> : <><Trash2 size={15} /> {mode === 'permanent' ? 'Delete permanently' : `Move to ${platform === 'win32' ? 'Recycle Bin' : 'Trash'}`}</>}</button></footer>
          </>
        ) : (
          <>
            <div className="delete-results">
              {succeeded.length > 0 && <div className="dialog-notice notice-success"><ShieldCheck size={18} /><span><b>{formatBytes(freed)} cleared</b><small>{succeeded.length} item{succeeded.length === 1 ? '' : 's'} processed</small></span></div>}
              {sentToTrash && <div className="dialog-notice notice-info"><CircleAlert size={16} /><span>Items are in {platform === 'win32' ? 'Recycle Bin' : 'Trash'}. Free space returns after it is emptied.</span></div>}
              {failed.length > 0 && <div className="dialog-notice notice-warning"><AlertTriangle size={17} /><span><b>{failed.length} item{failed.length === 1 ? '' : 's'} could not be removed</b><small>{failed.slice(0, 5).map((item) => `${basename(item.p)} — ${item.error}`).join(' · ')}</small></span></div>}
              {result.results.some((item) => item.partial) && <div className="dialog-notice notice-info"><CircleAlert size={16} /><span>Some files were in use and skipped. They are safe to review and retry later.</span></div>}
              {result.disk && result.diskBefore && <p className="disk-after-note">Drive now reports {formatBytes(result.disk.free)} free.</p>}
            </div>
            <footer className="delete-dialog-actions"><button type="button" className="button button-primary" onClick={close}>Done</button></footer>
          </>
        )}
      </div>
    </dialog>
  );
}
