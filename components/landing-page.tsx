'use client';

import {
  ArrowDownRight,
  ArrowRight,
  Check,
  FileSearch,
  Fingerprint,
  FolderTree,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Brand } from '@/components/brand-mark';
import { SpaceMapIllustration } from '@/components/space-map-illustration';

const features = [
  {
    icon: FolderTree,
    title: 'See the whole picture',
    body: 'Explore a visual map of folders, file types, and the largest items on your disk.',
  },
  {
    icon: Sparkles,
    title: 'Find the easy wins',
    body: 'Spot rebuildable caches and space hogs, with a clear note before you act.',
  },
  {
    icon: FileSearch,
    title: 'Check before you clear',
    body: 'Find byte-for-byte duplicates and review every selection before deleting.',
  },
];

export function LandingPage() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <Brand />
        <div className="local-badge"><span /> Runs on this computer</div>
      </header>

      <section className="landing-hero">
        <div className="hero-copy">
          <div className="privacy-chip"><ShieldCheck size={15} /> Your files stay yours</div>
          <h1>Find what’s<br />eating your disk.</h1>
          <p className="hero-lead">
            Get a clear map of what’s taking up space, then decide what to clean up. SpaceScope
            runs locally—your scan never leaves this computer.
          </p>
          <div className="hero-actions">
            <a className="button button-primary button-large" href="/scan">
              Start a scan <ArrowRight size={17} />
            </a>
            <a className="text-link" href="#how-it-works">See how it works <ArrowDownRight size={16} /></a>
          </div>
          <div className="hero-assurance">
            <span><Check size={14} /> No account</span>
            <span><Check size={14} /> No uploads</span>
            <span><Check size={14} /> Review before cleanup</span>
          </div>
        </div>
        <div className="hero-art">
          <SpaceMapIllustration />
          <div className="hero-note">
            <span className="hero-note-icon"><Fingerprint size={17} /></span>
            <span><b>Private by design</b><small>Everything stays on this device.</small></span>
            <span className="hero-note-check"><Check size={15} /></span>
          </div>
        </div>
      </section>

      <section className="feature-section" id="how-it-works">
        <div className="section-heading">
          <h2>Make room with confidence.</h2>
          <p>Understand first. Choose what happens next.</p>
        </div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, body }, index) => (
            <article className="feature-item" key={title}>
              <span className={`feature-icon feature-icon-${index}`}><Icon size={19} /></span>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="safety-strip">
        <div className="safety-icon"><ShieldCheck size={21} /></div>
        <div>
          <h2>Cleanup stays in your hands.</h2>
          <p>Items move to Trash by default. Protected folders are off-limits, and permanent deletion takes an extra confirmation.</p>
        </div>
        <a href="/scan" className="button button-outline">Take a look <ArrowRight size={16} /></a>
      </section>

      <footer className="landing-footer">
        <Brand compact />
        <span><ShieldCheck size={14} /> Local-only · Nothing is uploaded</span>
      </footer>
    </main>
  );
}
