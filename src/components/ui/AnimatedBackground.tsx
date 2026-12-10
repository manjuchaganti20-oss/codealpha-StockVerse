import { useEffect, useRef } from 'react';
import { useStockverse } from '../../context/StockverseContext';

const FLOATING_SYMBOLS = [
  { char: '₹', left: '8%', top: '18%', delay: '0s' },
  { char: '$', left: '88%', top: '14%', delay: '1.5s' },
  { char: '€', left: '76%', top: '68%', delay: '3s' },
  { char: '%', left: '18%', top: '76%', delay: '2.2s' },
  { char: '↗', left: '54%', top: '12%', delay: '4s' },
];

export function AnimatedBackground() {
  const { state } = useStockverse();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationsActive =
    state.settings.animationsEnabled && !state.settings.reducedMotion;
  const isDark = state.settings.theme === 'dark';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !animationsActive) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles = Array.from({ length: 24 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.12 - Math.random() * 0.25,
      alpha: 0.14 + Math.random() * 0.22,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) p.y = height + 10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(56, 189, 248, ${p.alpha})`
          : `rgba(79, 70, 229, ${p.alpha * 0.55})`;
        ctx.fill();
      }
      frameId = window.requestAnimationFrame(render);
    };

    frameId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [animationsActive, isDark]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print"
    >
      {/* Gradient Orbs */}
      <div
        className={`absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full blur-[120px] ${
          animationsActive ? 'sv-gradient-orb' : ''
        } ${
          isDark
            ? 'bg-indigo-600/20'
            : 'bg-indigo-300/30'
        }`}
      />
      <div
        className={`absolute top-1/3 -right-40 h-[480px] w-[480px] rounded-full blur-[120px] ${
          animationsActive ? 'sv-gradient-orb' : ''
        } ${
          isDark
            ? 'bg-cyan-500/15'
            : 'bg-cyan-300/25'
        }`}
        style={{ animationDelay: '-6s' }}
      />
      <div
        className={`absolute -bottom-44 left-1/3 h-[420px] w-[420px] rounded-full blur-[120px] ${
          isDark
            ? 'bg-violet-600/15'
            : 'bg-violet-200/30'
        }`}
      />

      {/* Subtle Decorative Stock Chart Line SVG */}
      <svg
        className={`absolute inset-x-0 bottom-0 h-56 w-full ${
          isDark ? 'opacity-[0.07]' : 'opacity-[0.06]'
        }`}
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
      >
        <path
          d="M0,185 L120,162 L240,174 L360,132 L480,145 L600,98 L720,115 L840,76 L960,92 L1080,54 L1200,72 L1320,38 L1440,52"
          fill="none"
          stroke={isDark ? '#22D3EE' : '#4F46E5'}
          strokeWidth="2"
        />
        <path
          d="M0,198 L160,186 L320,190 L480,164 L640,170 L800,138 L960,148 L1120,116 L1280,124 L1440,94"
          fill="none"
          stroke={isDark ? '#818CF8' : '#0891B2'}
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
      </svg>

      {/* Floating Financial Symbols */}
      {animationsActive &&
        FLOATING_SYMBOLS.map((sym) => (
          <span
            key={sym.char}
            style={{ left: sym.left, top: sym.top, animationDelay: sym.delay }}
            className={`sv-float-glyph absolute select-none font-mono text-2xl font-semibold ${
              isDark ? 'text-cyan-300/[0.06]' : 'text-indigo-900/[0.06]'
            }`}
          >
            {sym.char}
          </span>
        ))}

      {/* Subtle Moving Particles Canvas */}
      {animationsActive && (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      )}
    </div>
  );
}
