import { useEffect, useRef, useState } from 'react';
import { useStockverse } from '../../context/StockverseContext';

interface AnimatedNumberProps {
  value: number;
  formatter: (val: number) => string;
  durationMs?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  formatter,
  durationMs = 650,
  className = '',
}: AnimatedNumberProps) {
  const { state } = useStockverse();
  const allowMotion =
    state.settings.animationsEnabled && !state.settings.reducedMotion;
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevValueRef = useRef<number>(0);

  useEffect(() => {
    if (!allowMotion) {
      setDisplayValue(value);
      prevValueRef.current = value;
      return;
    }

    const startVal = prevValueRef.current;
    const endVal = Number.isFinite(value) ? value : 0;
    const startTime = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplayValue(startVal + (endVal - startVal) * eased);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        prevValueRef.current = endVal;
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
      prevValueRef.current = endVal;
    };
  }, [value, durationMs, allowMotion]);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatter(displayValue)}
    </span>
  );
}
