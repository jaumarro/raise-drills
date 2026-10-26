'use client';

import { useEffect, useRef, useState } from 'react';
import type { DrillMode } from '../core/domain/training';
import { mountTrainer } from '../trainer/engine';
import '../trainer/trainer.css';

export type { DrillMode } from '../core/domain/training';

export function Trainer({ data, mode = 'keys', preview = false }: { data: any; mode?: DrillMode; preview?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!root.current) return;
    setError('');
    try {
      return mountTrainer(root.current, data, mode, preview);
    } catch (cause) {
      root.current.replaceChildren();
      setError(cause instanceof Error ? cause.message : 'This layout could not be displayed.');
    }
  }, [data, mode, preview]);
  return <>
    {error && <p role="alert">{error}</p>}
    <div className={`trainer${preview ? ' trainer-preview' : ''}`} ref={root} />
  </>;
}
