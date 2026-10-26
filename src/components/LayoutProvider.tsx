'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import stockLayout from '../../layouts/raise2-stock.json';
import { MAX_EXPORT_BYTES, validateExport } from '../core/domain/layout.mjs';
import {
  LAYOUT_KEY,
  META_KEY,
  clearPracticeProgress,
  loadLayout,
  removeCorruptLayout,
  removeSavedLayout,
  saveLayout,
  type LayoutRecord,
} from '../adapters/browser-layout';

export type LayoutContextValue = {
  record: LayoutRecord | null;
  ready: boolean;
  notice: string;
  importFile(file: File): Promise<boolean>;
  removeLayout(): void;
  clearProgress(): void;
  useDemoLayout(): void;
  dismissNotice(): void;
};

const LayoutContext = createContext<LayoutContextValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'The layout could not be imported.';
}

export function LayoutProvider({ children }: { children: ReactNode }) {
  const [record, setRecord] = useState<LayoutRecord | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');

  const refreshStoredLayout = useCallback(() => {
    const loaded = loadLayout();
    setRecord(loaded.record);
    if (loaded.error) {
      setNotice(loaded.error);
      if (loaded.error.includes('damaged')) removeCorruptLayout();
    }
    setReady(true);
  }, []);

  useEffect(() => {
    refreshStoredLayout();
    const onStorage = (event: StorageEvent) => {
      if (event.key === LAYOUT_KEY || event.key === META_KEY || event.key === null) refreshStoredLayout();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshStoredLayout]);

  const importFile = useCallback(async (file: File) => {
    setNotice('');
    if (file.size > MAX_EXPORT_BYTES) {
      setNotice('Choose a JSON export smaller than 2 MB.');
      return false;
    }

    let raw: string;
    try {
      raw = await file.text();
    } catch {
      setNotice('The selected file could not be read. Choose the Bazecor export again.');
      return false;
    }

    try {
      const saved = saveLayout(raw, file.name);
      setRecord(saved);
      setNotice(`${saved.filename} is saved in this browser.`);
      return true;
    } catch (error) {
      try {
        const data = JSON.parse(raw);
        validateExport(data);
        setRecord({ data, raw, filename: file.name.slice(0, 240) || 'Bazecor export.json', savedAt: null, sessionOnly: true });
        setNotice('Your layout is ready for this session, but this browser could not save it.');
        return true;
      } catch {
        setNotice(errorMessage(error));
        return false;
      }
    }
  }, []);

  const removeLayout = useCallback(() => {
    setRecord(null);
    try {
      removeSavedLayout();
      setNotice('The saved layout and its layout-specific preferences were removed.');
    } catch {
      setNotice('The layout is hidden for this session, but browser storage could not remove the saved copy.');
    }
  }, []);

  const clearProgress = useCallback(() => {
    try {
      clearPracticeProgress();
      window.dispatchEvent(new CustomEvent('raise:stats-cleared'));
      setNotice('Practice progress was cleared. Your layout is unchanged.');
    } catch {
      setNotice('Browser storage could not clear practice progress.');
    }
  }, []);

  const useDemoLayout = useCallback(() => {
    validateExport(stockLayout);
    setRecord({
      data: stockLayout,
      raw: JSON.stringify(stockLayout),
      filename: 'Raise 2 stock demo',
      savedAt: null,
      sessionOnly: true,
      demo: true,
    });
    setNotice('You are practicing with the stock Raise 2 demo for this session.');
  }, []);

  const dismissNotice = useCallback(() => setNotice(''), []);
  const value = useMemo<LayoutContextValue>(() => ({
    record,
    ready,
    notice,
    importFile,
    removeLayout,
    clearProgress,
    useDemoLayout,
    dismissNotice,
  }), [record, ready, notice, importFile, removeLayout, clearProgress, useDemoLayout, dismissNotice]);

  return <LayoutContext.Provider value={value}>{children}</LayoutContext.Provider>;
}

export function useLayout(): LayoutContextValue {
  const context = useContext(LayoutContext);
  if (!context) throw new Error('useLayout must be used inside LayoutProvider.');
  return context;
}
