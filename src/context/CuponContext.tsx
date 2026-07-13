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

export interface CandidateLeg {
  partido_id: number;
  categoria: CategoriaApuesta;
  seleccion: string;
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
  getIncompatibility: (leg: CandidateLeg) => string | null;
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

export function getIncompatibilityReason(
  existing: CuponLegDraft,
  candidate: CandidateLeg
): string | null {
  if (existing.partido_id !== candidate.partido_id) return null;
  if (existing.categoria === candidate.categoria) return null; // Handled by replacing selection

  const catA = existing.categoria;
  const selA = existing.seleccion;
  const catB = candidate.categoria;
  const selB = candidate.seleccion;

  // Rule 1: first_scorer "sin_goles" contradictions
  if (catA === "first_scorer" && selA === "sin_goles") {
    if (catB === "match_result" && selB !== "empate") return "Primer gol 'Ninguno' exige que el resultado sea 'Empate'";
    if (catB === "btts" && selB === "si") return "Primer gol 'Ninguno' exige que 'Ambos marcan' sea 'No'";
    if (catB === "total_goals" && selB.startsWith("over_")) return "Primer gol 'Ninguno' exige que haya 'Menos' de 0.5 goles";
  }
  if (catB === "first_scorer" && selB === "sin_goles") {
    if (catA === "match_result" && selA !== "empate") return "Resultado debe ser 'Empate' si no hay goles";
    if (catA === "btts" && selA === "si") return "Ambos marcan debe ser 'No' si no hay goles";
    if (catA === "total_goals" && selA.startsWith("over_")) return "Total goles debe ser 'Menos' si no hay goles";
  }

  // Rule 2: total_goals "under_0_5" contradictions
  if (catA === "total_goals" && selA === "under_0_5") {
    if (catB === "match_result" && selB !== "empate") return "Menos de 0.5 goles exige que el resultado sea 'Empate'";
    if (catB === "btts" && selB === "si") return "Menos de 0.5 goles exige que 'Ambos marcan' sea 'No'";
    if (catB === "first_scorer" && selB !== "sin_goles") return "Menos de 0.5 goles exige que 'Primer gol' sea 'Ninguno'";
  }
  if (catB === "total_goals" && selB === "under_0_5") {
    if (catA === "match_result" && selA !== "empate") return "Resultado debe ser 'Empate' si hay menos de 0.5 goles";
    if (catA === "btts" && selA === "si") return "Ambos marcan debe ser 'No' si hay menos de 0.5 goles";
    if (catA === "first_scorer" && selA !== "sin_goles") return "Primer gol debe ser 'Ninguno' si hay menos de 0.5 goles";
  }

  // Rule 3: btts "si" contradictions
  if (catA === "btts" && selA === "si") {
    if (catB === "first_scorer" && selB === "sin_goles") return "Ambos marcan 'Si' es incompatible con 'Ninguno' en primer gol";
    if (catB === "total_goals" && (selB === "under_0_5" || selB === "under_1_5")) {
      return "Ambos marcan 'Si' exige al menos 2 goles (+1.5)";
    }
  }
  if (catB === "btts" && selB === "si") {
    if (catA === "first_scorer" && selA === "sin_goles") return "Ambos marcan 'Si' es incompatible con 'Ninguno' en primer gol";
    if (catA === "total_goals" && (selA === "under_0_5" || selA === "under_1_5")) {
      return "Ambos marcan 'Si' exige al menos 2 goles (+1.5)";
    }
  }

  // Rule 4: match_result local/visitante contradictions
  if (catA === "match_result" && (selA === "local" || selA === "visitante")) {
    if (catB === "first_scorer" && selB === "sin_goles") return "Si un equipo gana, el primer gol no puede ser 'Ninguno'";
    if (catB === "total_goals" && selB === "under_0_5") return "Si un equipo gana, debe haber al menos 1 gol (+0.5)";
  }
  if (catB === "match_result" && (selB === "local" || selB === "visitante")) {
    if (catA === "first_scorer" && selA === "sin_goles") return "Si un equipo gana, el primer gol no puede ser 'Ninguno'";
    if (catA === "total_goals" && selA === "under_0_5") return "Si un equipo gana, debe haber al menos 1 gol (+0.5)";
  }

  return null;
}

export function CuponProvider({ children }: { children: ReactNode }) {
  const [legs, setLegs] = useState<CuponLegDraft[]>(() => loadLegs());
  // No abrir solo por tener selecciones: en movil el usuario abre el cupon cuando quiere.
  const [panelOpen, setPanelOpen] = useState(false);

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

  const getIncompatibility = useCallback(
    (candidate: CandidateLeg) => {
      // Si ya está seleccionada exactamente la misma opción, no es incompatible consigo misma (es para desmarcar)
      const exactKey = `${candidate.partido_id}-${candidate.categoria}-${candidate.seleccion}`;
      if (legs.some((l) => l.key === exactKey)) return null;

      for (const existing of legs) {
        const reason = getIncompatibilityReason(existing, candidate);
        if (reason) return reason;
      }
      return null;
    },
    [legs],
  );

  const addLeg = useCallback(
    (leg: Omit<CuponLegDraft, "key">) => {
      const key = `${leg.partido_id}-${leg.categoria}-${leg.seleccion}`;
      setLegs((prev) => {
        if (prev.some((l) => l.key === key)) return prev;
        // Limpiar cualquier otra selección en la misma categoría del mismo partido
        const clean = prev.filter((l) => !(l.partido_id === leg.partido_id && l.categoria === leg.categoria));
        const next = [...clean, { ...leg, key }];
        saveLegs(next);
        return next;
      });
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
        if (exists) {
          const next = prev.filter((l) => l.key !== key);
          saveLegs(next);
          return next;
        } else {
          // Limpiar cualquier otra selección en la misma categoría del mismo partido
          const clean = prev.filter((l) => !(l.partido_id === leg.partido_id && l.categoria === leg.categoria));
          const next = [...clean, { ...leg, key }];
          saveLegs(next);
          return next;
        }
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
      getIncompatibility,
    }),
    [legs, panelOpen, addLeg, removeLeg, toggleLeg, clearLegs, isSelected, getIncompatibility],
  );

  return <CuponContext.Provider value={value}>{children}</CuponContext.Provider>;
}

export function useCupon(): CuponContextValue {
  const ctx = useContext(CuponContext);
  if (!ctx) throw new Error("useCupon debe usarse dentro de CuponProvider");
  return ctx;
}

