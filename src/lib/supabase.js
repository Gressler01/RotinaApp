import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yfhqfkofduymlrjoxfum.supabase.co';
const supabasePublishableKey = 'sb_publishable_Pf18DZIOKJiGm6d6_dpsbg_Caml3ZzH';
const rememberSessionKey = 'rotinaapp_remember_session';

async function shouldRememberSession() {
  const value = await AsyncStorage.getItem(rememberSessionKey);

  return value === 'true';
}

const authStorage = {
  async getItem(key) {
    const rememberSession = await shouldRememberSession();

    if (!rememberSession) {
      return null;
    }

    return AsyncStorage.getItem(key);
  },
  async setItem(key, value) {
    const rememberSession = await shouldRememberSession();

    if (!rememberSession) {
      await AsyncStorage.removeItem(key);
      return;
    }

    await AsyncStorage.setItem(key, value);
  },
  async removeItem(key) {
    await AsyncStorage.removeItem(key);
  },
};

export async function setRememberSessionPreference(rememberSession) {
  await AsyncStorage.setItem(rememberSessionKey, rememberSession ? 'true' : 'false');
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
