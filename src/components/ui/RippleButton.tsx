import React, { useState } from 'react';
import { useStockverse } from '../../context/StockverseContext';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface RippleButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function RippleButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  onClick,
  ...rest
}: RippleButtonProps) {
  const { state } = useStockverse();
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const allowMotion =
    state.settings.animationsEnabled && !state.settings.reducedMotion;

  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      'bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 text-white hover:from-indigo-500 hover:via-violet-500 hover:to-cyan-500 shadow-sm hover:shadow-indigo-500/25',
    secondary:
      'border border-slate-300 bg-white/90 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800',
    ghost:
      'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800/70',
    danger:
      'border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25',
  };

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[36px] px-3 py-1.5 text-xs'
      : 'min-h-[40px] px-4 py-2 text-sm';

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (allowMotion && !rest.disabled) {
      const rect = e.currentTarget.getBoundingClientRect();
      const d = Math.max(rect.width, rect.height);
      const id = Date.now() + Math.random();
      setRipples((prev) => [
        ...prev,
        {
          id,
          x: e.clientX - rect.left - d / 2,
          y: e.clientY - rect.top - d / 2,
          size: d,
        },
      ]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 550);
    }
    onClick?.(e);
  };

  return (
    <button
      {...rest}
      onClick={handleClick}
      className={`relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl font-medium transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 ${sizeClasses} ${variantClasses[variant]} ${className}`}
    >
      {ripples.map((rp) => (
        <span
          key={rp.id}
          className="sv-ripple-circle opacity-25"
          style={{
            left: rp.x,
            top: rp.y,
            width: rp.size,
            height: rp.size,
          }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center gap-2 whitespace-nowrap">
        {children}
      </span>
    </button>
  );
}
