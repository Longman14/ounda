'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Ban, Check, ShieldCheck } from 'lucide-react';
import { Brand } from '@/components/brand-mark';
import { ScanVisualization } from '@/components/scan-visualization';
import { StorageQuest } from '@/components/storage-quest';
import { api } from '@/lib/api';
import { displayPath, formatBytes, formatCount, formatDuration } from '@/lib/format';
import type { BootData, ScanStatus } from '@/lib/types';

export function ScanProgress() {
  const [status, setStatus] = useState<ScanStatus | null>(null);
  const [boot, setBoot] = useState<BootData | null>(null);
  const [error, setError] = useState('');
  const [cancelled, setCancelled] = useState(false);
  const [cancelRequested, setCancelRequested] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    let active = true;
    let polling = false;
    const poll = async () => {
      if (polling || !active) return;
      polling = true;
      try {
        const [nextStatus, nextBoot] = await Promise.all([
          api<ScanStatus>('/api/status'),
          boot ? Promise.resolve(boot) : api<BootData>('/api/boot'),
        ]);
        if (!active) return;
        setStatus(nextStatus);
        setBoot(nextBoot);
        if (nextStatus.state === 'done') window.location.replace('/dashboard');
        else if (nextStatus.state === 'error') setError(nextStatus.error || 'The scan could not be completed.');
        else if (nextStatus.state === 'idle' || nextStatus.state === 'cancelled') setCancelled(true);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not reach the local scanner.');
      } finally {
        polling = false;
      }
    };
    void poll();
    const pollId = window.setInterval(() => void poll(), 650);
    const clockId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      active = false;
      window.clearInterval(pollId);
      window.clearInterval(clockId);
    };
  }, [boot]);

  async function cancelScan() {
    try {
      await api('/api/scan/cancel', {});
      setCancelRequested(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not cancel the scan.');
    }
  }

  if (cancelled || error || (status && status.state !== 'scanning' && status.state !== 'done')) {
    return (
      <main className="scan-wait-shell">
        <header className="setup-nav"><Brand compact /><a href="/scan" className="back-link"><ArrowLeft size={16} /> Choose another scan</a></header>
        <section className="scan-error">
          <span className="error-mark"><Ban size={23} /></span>
          <h1>{cancelled ? 'Scan stopped' : 'We couldn’t finish the scan.'}</h1>
          <p>{error || 'No scan is currently running. Your files have not been changed.'}</p>
          <a className="button button-primary" href="/scan">Back to scan setup</a>
        </section>
      </main>
    );
  }

  const files = status?.files || 0;
  const dirs = status?.dirs || 0;
  const elapsed = status?.startedAt ? now - status.startedAt : 0;
  const categories = status?.catSize || [];
  const total = categories.reduce((sum, size) => sum + size, 0) || 1;
  const path = status?.cur ? displayPath(status.cur, boot?.home) : 'Preparing your scan…';

  return (
    <main className="scan-wait-shell">
      <header className="setup-nav"><Brand compact /><span className="live-tag"><i /> SCAN IN PROGRESS</span></header>
      <div className="scan-wait-layout">
        <section className="scan-live-panel" aria-live="polite">
          <ScanVisualization files={files} dirs={dirs} />
          <h1>Mapping your storage.</h1>
          <p className="scan-live-path" title={status?.cur}>{path}</p>
          <div className="scan-metrics">
            <div><b>{formatBytes(status?.bytes || 0)}</b><span>FOUND</span></div>
            <div><b>{formatCount(files)}</b><span>FILES</span></div>
            <div><b>{formatDuration(elapsed)}</b><span>ELAPSED</span></div>
          </div>
          <div className="scan-category-track" aria-label="File type data discovered">
            {categories.map((size, index) => size > 0 && (
              <span key={index} style={{ flexGrow: size / total, background: `var(--category-${index})` }} />
            ))}
          </div>
          <div className="scan-current-path"><span>SCANNING</span><code>{path}</code></div>
          <p className="scan-time-note"><ShieldCheck size={15} /> Larger drives can take a couple of minutes. The estimate depends on storage size, file count, and drive speed.</p>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button type="button" className="button button-muted" onClick={() => void cancelScan()} disabled={cancelRequested}>{cancelRequested ? 'Stopping scan…' : 'Cancel scan'}</button>
        </section>
        <StorageQuest />
      </div>
      <footer className="scan-wait-footer"><span><Check size={14} /> Your data stays on this device</span><span>{formatCount(dirs)} folders checked · {formatCount(status?.errors || 0)} unreadable</span></footer>
    </main>
  );
}
