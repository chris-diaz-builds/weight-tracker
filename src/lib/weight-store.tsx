import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Unit = 'lbs' | 'kg';
/** Weights are stored in kg and converted for display. `date` is an ISO string. */
export type Entry = { id: string; date: string; kg: number };

type Stored = { name: string; unit: Unit; goalKg: number | null; entries: Entry[] };

const KEY = 'weight-tracker:v1';
const LBS_PER_KG = 2.20462262185;
const DEFAULTS: Stored = { name: '', unit: 'lbs', goalKg: null, entries: [] };

export const toUnit = (kg: number, unit: Unit) => (unit === 'kg' ? kg : kg * LBS_PER_KG);
export const fromUnit = (value: number, unit: Unit) => (unit === 'kg' ? value : value / LBS_PER_KG);
export const formatWeight = (kg: number, unit: Unit) => `${toUnit(kg, unit).toFixed(1)} ${unit}`;
export const formatDate = (iso: string, withYear = false) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : null),
  });

/** Parses user input like "185.5" or "185,5". Returns null when it isn't a sane weight. */
export function parseWeight(text: string): number | null {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) && n > 20 && n < 1000 ? n : null;
}

type WeightContextValue = {
  ready: boolean;
  /** The user's display name; empty when not set. */
  name: string;
  unit: Unit;
  goalKg: number | null;
  /** Sorted oldest to newest. */
  entries: Entry[];
  addEntry: (kg: number) => void;
  removeEntry: (id: string) => void;
  setName: (name: string) => void;
  setUnit: (unit: Unit) => void;
  setGoalKg: (kg: number | null) => void;
  resetAll: () => void;
};

const WeightContext = createContext<WeightContextValue | null>(null);

export function WeightProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Stored>(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...DEFAULTS, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [ready, state]);

  const entries = useMemo(
    () => [...state.entries].sort((a, b) => a.date.localeCompare(b.date)),
    [state.entries],
  );

  const value: WeightContextValue = {
    ready,
    name: state.name,
    unit: state.unit,
    goalKg: state.goalKg,
    entries,
    addEntry: (kg) =>
      setState((s) => ({
        ...s,
        entries: [...s.entries, { id: String(Date.now()), date: new Date().toISOString(), kg }],
      })),
    removeEntry: (id) => setState((s) => ({ ...s, entries: s.entries.filter((e) => e.id !== id) })),
    setName: (name) => setState((s) => ({ ...s, name })),
    setUnit: (unit) => setState((s) => ({ ...s, unit })),
    setGoalKg: (goalKg) => setState((s) => ({ ...s, goalKg })),
    // Resetting clears weigh-ins and the goal, but keeps who the app belongs to.
    resetAll: () => setState((s) => ({ ...DEFAULTS, name: s.name })),
  };

  return <WeightContext.Provider value={value}>{children}</WeightContext.Provider>;
}

export function useWeights() {
  const ctx = useContext(WeightContext);
  if (!ctx) throw new Error('useWeights must be used inside <WeightProvider>');
  return ctx;
}
