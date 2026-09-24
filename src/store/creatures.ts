import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Creatura } from '@/data/types';
import { SEED_CREATURES } from '@/data/creatures';
import { normalizzaProfilo } from '@/data/png';

export interface SceneEntry {
  instanceId: string;
  creatureId: string;
  vitalita: number;
}

interface CreatureState {
  /** creature create dall'utente (i seed vivono in SEED_CREATURES, sempre presenti) */
  userCreatures: Creatura[];
  /** istanze schierate nella scena corrente (pool del Narratore) */
  scene: SceneEntry[];

  addCreature: (c: Creatura) => void;
  updateCreature: (id: string, patch: Partial<Creatura>) => void;
  removeCreature: (id: string) => void;

  addToScene: (creatureId: string) => void;
  removeFromScene: (instanceId: string) => void;
  setVitalita: (instanceId: string, v: number) => void;
  clearScene: () => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const useCreatures = create<CreatureState>()(
  persist(
    (set, get) => ({
      userCreatures: [],
      scene: [],

      addCreature: (c) => set((s) => ({ userCreatures: [...s.userCreatures, c] })),
      updateCreature: (id, patch) =>
        set((s) => ({ userCreatures: s.userCreatures.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      removeCreature: (id) =>
        set((s) => ({
          userCreatures: s.userCreatures.filter((c) => c.id !== id),
          scene: s.scene.filter((e) => e.creatureId !== id),
        })),

      addToScene: (creatureId) => {
        const all = [...SEED_CREATURES, ...get().userCreatures];
        const src = all.find((c) => c.id === creatureId);
        if (!src) return;
        set((s) => ({ scene: [...s.scene, { instanceId: uid(), creatureId, vitalita: src.vitalitaMax }] }));
      },
      removeFromScene: (instanceId) =>
        set((s) => ({ scene: s.scene.filter((e) => e.instanceId !== instanceId) })),
      setVitalita: (instanceId, v) =>
        set((s) => ({ scene: s.scene.map((e) => (e.instanceId === instanceId ? { ...e, vitalita: v } : e)) })),
      clearScene: () => set({ scene: [] }),
    }),
    {
      name: 'eterea-vtt-creatures',
      version: 2,
      /* I profili salvati prima dell'Appendice III avevano un solo
         «livello medio»: si riportano nella forma nuova senza perderli. */
      migrate: (vecchio: any, versione) => {
        if (versione >= 2 || !vecchio) return vecchio;
        return { ...vecchio, userCreatures: (vecchio.userCreatures ?? []).map(normalizzaProfilo) };
      },
    },
  ),
);

/** Elenco completo: seed di manuale + creature utente. */
export function useAllCreatures(): Creatura[] {
  const user = useCreatures((s) => s.userCreatures);
  return [...SEED_CREATURES, ...user];
}
