import * as SecureStore from 'expo-secure-store';

const sessionKey = 'apni.mobile.session';

export async function getSession() {
  return SecureStore.getItemAsync(sessionKey);
}

export async function saveSession(token) {
  return SecureStore.setItemAsync(sessionKey, token);
}

export async function clearSession() {
  return SecureStore.deleteItemAsync(sessionKey);
}
