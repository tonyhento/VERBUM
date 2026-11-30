/**
 * Inicia a sessão da conta junto com o app (Etapa 6.2).
 *
 * Roda depois que os bancos abriram e NÃO bloqueia a abertura: sem internet, sem
 * Supabase configurado ou com falha no armazenamento seguro, o app segue normalmente
 * com a identidade local ativa.
 */
import * as SecureStore from 'expo-secure-store';
import type { SQLiteDatabase } from 'expo-sqlite';
import { AppState } from 'react-native';

import { createOwnerRepository, type Owner } from '@/repositories/ownerRepository';
import {
  createOwnerSettingsRepository,
  createSettingsRepository,
} from '@/repositories/settingsRepository';
import { useAuthStore } from '@/state/authStore';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useUserDataStore } from '@/state/userDataStore';

import { configureCloudStorage, getCloudClient } from './client';
import { readCloudConfig } from './config';
import { createChunkedSecureStorage } from './secureStorage';
import { createSessionManager, type SessionManager } from './session';

let current: SessionManager | null = null;

/** Recarrega preferências e telas para a identidade que acabou de ficar ativa. */
async function reloadForOwner(user: SQLiteDatabase, owner: Owner): Promise<void> {
  await usePreferencesStore.getState().hydrate({
    device: createSettingsRepository(user),
    owner: createOwnerSettingsRepository(user, owner.id),
  });
  useUserDataStore.getState().bump();
}

export async function startAccountSession(user: SQLiteDatabase): Promise<void> {
  current?.stop();
  current = null;
  const owners = createOwnerRepository(user);
  let auth = null;
  if (readCloudConfig().status === 'ready') {
    configureCloudStorage(createChunkedSecureStorage(SecureStore));
    auth = getCloudClient()?.auth ?? null;
  }
  const manager = createSessionManager({
    auth,
    owners,
    onOwnerChanged: (owner) => reloadForOwner(user, owner),
    appState: AppState,
  });
  current = manager;
  try {
    await manager.start();
  } catch {
    // Falha ao ler a sessão guardada (ex.: armazenamento seguro indisponível): o app
    // continua com a identidade local; nada é apagado.
    const active = await owners.getActiveOwner();
    useAuthStore.getState().set({
      status: active.kind === 'account' ? 'expired' : 'guest',
      signOut: manager.signOut,
    });
  }
}
