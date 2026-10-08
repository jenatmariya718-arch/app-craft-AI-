import React, { useEffect, useState } from 'react';
import { Blocks, LayoutDashboard, ShoppingBag, Sparkles, Store } from 'lucide-react';

export default function SplashScreen({ onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    const duration = 4200;
    let frameId;

    const tick = now => {
      const nextProgress = Math.min(100, ((now - startedAt) / duration) * 100);
      setProgress(nextProgress);
      if (nextProgress < 100) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        window.setTimeout(onComplete, 220);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [onComplete]);

  const stage = Math.min(3, Math.floor(progress / 25));
  const particles = Array.from({ length: 24 }, (unused, particleId) => particleId);

  return (
    <main className="splash-screen flex min-h-screen items-center justify-center overflow-hidden px-6 text-white">
      <div className="splash-aurora splash-aurora-one" />
      <div className="splash-aurora splash-aurora-two" />
      <div className="splash-particles" aria-hidden="true">
        {particles.map(particleId => (
          <span key={particleId} style={{ '--particle-id': particleId }} />
        ))}
      </div>
      <section className="splash-stage w-full max-w-3xl text-center">
        <div className={`splash-idea ${stage === 0 ? 'is-visible' : ''}`}>
          <div className="splash-logo mx-auto flex h-20 w-20 items-center justify-center rounded-[1.6rem]">
            <Sparkles className="h-9 w-9 text-white" strokeWidth={1.8} />
          </div>
          <p className="splash-kicker mt-7">Business idea</p>
          <h1 className="splash-title mt-2 text-4xl font-black tracking-tight sm:text-6xl">Make it real.</h1>
          <p className="splash-subtitle mx-auto mt-3 max-w-md text-sm text-white/60 sm:text-base">Your next business is taking shape.</p>
        </div>

        <div className={`splash-builder ${stage >= 1 ? 'is-visible' : ''}`} aria-hidden={stage < 1}>
          <div className="splash-wireframe">
            <div className="splash-wireframe-sidebar"><span /><span /><span /><span /></div>
            <div className="splash-wireframe-content">
              <div className="splash-wireframe-top"><span /><span /><span /></div>
              <div className="splash-wireframe-hero"><Store className="h-6 w-6" /><span /></div>
              <div className="splash-wireframe-grid"><i /><i /><i /><i /></div>
            </div>
          </div>
          <div className="splash-components">
            <span><LayoutDashboard /> Dashboard</span>
            <span><ShoppingBag /> Orders</span>
            <span><Blocks /> Catalog</span>
          </div>
        </div>

        <div className={`splash-preview ${stage === 3 ? 'is-visible' : ''}`} aria-hidden={stage < 3}>
          <div className="splash-preview-bar"><span /><span /><span /></div>
          <div className="splash-preview-body">
            <div className="splash-preview-nav"><b /><span /><span /><span /></div>
            <div className="splash-preview-main">
              <div className="splash-preview-heading"><span /><i /></div>
              <div className="splash-preview-cards"><i /><i /><i /></div>
              <div className="splash-preview-table"><span /><span /><span /><span /></div>
            </div>
          </div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-white/55">Your app is ready</p>
        </div>

        <div className="splash-progress-wrap mx-auto mt-10 max-w-xs">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
            <span>{stage === 0 ? 'Thinking' : stage === 1 ? 'Sketching' : stage === 2 ? 'Building' : 'Launching'}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="splash-progress-track mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="splash-progress h-full rounded-full" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </section>
    </main>
  );
}
