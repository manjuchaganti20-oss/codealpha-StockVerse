import React, { useRef, useState } from 'react';
import { useStockverse } from '../../context/StockverseContext';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  tilt?: boolean;
  glow?: boolean;
  onClick?: () => void;
}

export function GlassCard({
  children,
  className = '',
  tilt = false,
  glow = true,
  onClick,
}: GlassCardProps) {
  const { state } = useStockverse();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [transformStyle, setTransformStyle] = useState<string>('');
  const allowMotion =
    state.settings.animationsEnabled && !state.settings.reducedMotion;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tilt || !allowMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    const rotateY = x * 5;
    const rotateX = -y * 5;
    setTransformStyle(
      `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`
    );
  };

  const handleMouseLeave = () => {
    if (transformStyle) {
      setTransformStyle('');
    }
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={tilt && transformStyle ? { transform: transformStyle } : undefined}
      className={`rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md transition-[transform,box-shadow,border-color] duration-200 dark:border-slate-800/80 dark:bg-slate-900/65 ${
        glow
          ? 'hover:border-indigo-300/80 hover:shadow-[0_10px_30px_-10px_rgba(79,70,229,0.22)] dark:hover:border-cyan-500/40 dark:hover:shadow-[0_12px_34px_-12px_rgba(6,182,212,0.28)]'
          : ''
      } ${onClick ? 'cursor-pointer' : ''} print-clean ${className}`}
    >
      {children}
    </div>
  );
}
