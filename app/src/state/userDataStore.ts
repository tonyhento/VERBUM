import { create } from 'zustand';

interface UserDataState {
  /** Aumenta a cada alteração de dados pessoais; telas recarregam do SQLite quando muda. */
  revision: number;
  bump: () => void;
}

/** Sinal de "dados mudaram". Não guarda dados: o SQLite é a fonte da verdade. */
export const useUserDataStore = create<UserDataState>((set) => ({
  revision: 0,
  bump: () => set((s) => ({ revision: s.revision + 1 })),
}));
