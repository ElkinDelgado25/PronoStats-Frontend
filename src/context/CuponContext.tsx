import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CategoriaApuesta } from "../types";

export interface CuponLegDraft {
  key: string;
  partido_id: number;
  categoria: CategoriaApuesta;
  seleccion: string;
  label: string;
  probabilidad?: number;
}

interface CuponContextValue {
  legs: CuponLegDraft[];
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  addLeg: (leg: Omit<CuponLegDraft, "key">) => void;
  removeLeg: (key: string) => void;
  toggleLeg: (leg: Omit<CuponLegDraft, "key">) => void;
  clearLegs: () => void;
  isSelected: (partidoId: number, categoria: CategoriaApuesta, seleccion: string) => boolean;
}

const CuponContext = createContext<CuponContextValue | undefined>(undefined);

const STORAGE_KEY = "pronostats_cupon_legs";

function loadLegs(): CuponLegDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CuponLegDraft[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLegs(legs: CuponLegDraft[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(legs));
}

export function CuponProvider({ children }: { children: ReactNode }) {
  const [legs, setLegs] = useState<CuponLegDraft[]>(() => loadLegs());
  const [panelOpen, setPanelOpen] = useState(() => loadLegs().length > 0);

  const persist = useCallback((next: CuponLegDraft[]) => {
    setLegs(next);
    saveLegs(next);
  }, []);

  const isSelected = useCallback(
    (partidoId: number, categoria: CategoriaApuesta, seleccion: string) =>
      legs.some(
        (l) =>
          l.partido_id === partidoId &&
          l.categoria === categoria &&
          l.seleccion === seleccion,
      ),
    [legs],
  );

  const addLeg = useCallback(
    (leg: Omit<CuponLegDraft, "key">) => {
      const key = `${leg.partido_id}-${leg.categoria}-${leg.seleccion}`;
      setLegs((prev) => {
        if (prev.some((l) => l.key === key)) return prev;
        const next = [...prev, { ...leg, key }];
        saveLegs(next);
        return next;
      });
      setPanelOpen(true);
    },
    [],
  );

  const removeLeg = useCallback((key: string) => {
    setLegs((prev) => {
      const next = prev.filter((l) => l.key !== key);
      saveLegs(next);
      return next;
    });
  }, []);

  const toggleLeg = useCallback(
    (leg: Omit<CuponLegDraft, "key">) => {
      const key = `${leg.partido_id}-${leg.categoria}-${leg.seleccion}`;
      setLegs((prev) => {
        const exists = prev.some((l) => l.key === key);
        const next = exists ? prev.filter((l) => l.key !== key) : [...prev, { ...leg, key }];
        saveLegs(next);
        if (!exists) setPanelOpen(true);
        return next;
      });
    },
    [],
  );

  const clearLegs = useCallback(() => {
    persist([]);
    setPanelOpen(false);
  }, [persist]);

  const value = useMemo(
    () => ({
      legs,
      panelOpen,
      setPanelOpen,
      addLeg,
      removeLeg,
      toggleLeg,
      clearLegs,
      isSelected,
    }),
    [legs, panelOpen, addLeg, removeLeg, toggleLeg, clearLegs, isSelected],
  );

  return <CuponContext.Provider value={value}>{children}</CuponContext.Provider>;
}

export function useCupon(): CuponContextValue {
  const ctx = useContext(CuponContext);
  if (!ctx) throw new Error("useCupon debe usarse dentro de CuponProvider");
  return ctx;
}
