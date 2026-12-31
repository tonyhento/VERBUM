/**
 * Inicia a sessão da conta na versão web (D-072). Mesma regra do app (bootstrap.ts): não
 * bloqueia a abertura e, sem nuvem configurada, só existe o modo visitante.
 *
 * Diferenças: a sessão fica no armazenamento do navegador (não há Android Keystore) e o
 * Google é o login por redirecionamento (googleWeb.ts).
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { AppState } from 'react-native';

import { createOwnerRepository, type Owner } from '@/repositories/ownerRepository';
import {
  createOwnerSettingsRepository,
  createSettingsRepository,
} from '@/repositories/settingsRepository';
import { useAuthStore } from '@/state/authStore';
import { usePreferencesStore } from '@/state/preferencesStore';
import { useToastStore } from '@/state/toastStore';
import { useUserDataStore } from '@/state/userDataStore';

import { configureCloudStorage, getCloudClient, type AuthStorage } from './client';
import { readCloudConfig } from './config';
import { createGoogleWeb } from './googleWeb';
import { createSessionManager, type SessionManager } from './session';

const browserStorage: AuthStorage = {
  getItem: async (key) => window.localStorage.getItem(key),
  setItem: async (key, value) => window.localStorage.setItem(key, value),
  removeItem: async (key) => window.localStorage.removeItem(key),
};

let current: SessionManager | null = null;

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
  // Pede ao navegador para não apagar o Diário e os grifos quando faltar espaço.
  void navigator.storage?.persist?.().catch(() => false);
  const owners = createOwnerRepository(user);
  let auth = null;
  if (readCloudConfig().status === 'ready') {
    configureCloudStorage(browserStorage);
    auth = getCloudClient()?.auth ?? null;
  }

  const manager = createSessionManager({
    auth,
    owners,
    onOwnerChanged: (owner) => reloadForOwner(user, owner),
    appState: AppState,
  });
  current = manager;

  const google = auth
    ? createGoogleWeb({
        auth,
        redirectTo: new URL('/app/retorno.html', window.location.origin).href,
        goTo: (url) => window.location.assign(url),
        onComeBack: (callback) =>
          window.addEventListener('pageshow', (e) => e.persisted && callback(), { once: true }),
        tab: window.sessionStorage,
      })
    : null;
  useAuthStore.getState().set({
    google: google ? 'ready' : 'not_configured',
    signInWithGoogle: google ? google.signIn : null,
  });

  try {
    const returned = google ? await google.finish() : 'none';
    await manager.start();
    if (returned === 'signedIn') useToastStore.getState().show('Você entrou na sua conta');
    if (returned === 'failed')
      useToastStore.getState().show('Não foi possível entrar com Google. Tente de novo.');
  } catch {
    const active = await owners.getActiveOwner();
    useAuthStore.getState().set({
      status: active.kind === 'account' ? 'expired' : 'guest',
      signOut: manager.signOut,
    });
  }
}
