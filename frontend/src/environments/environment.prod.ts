type RuntimeConfig = {
  apiUrl?: string;
  supabase?: {
    url?: string;
    key?: string;
  };
  enableDebugLogs?: boolean;
};

const runtimeConfig = (globalThis as { __MYNIPTO_CONFIG__?: RuntimeConfig }).__MYNIPTO_CONFIG__;

export const environment = {
  production: true,
  apiUrl: runtimeConfig?.apiUrl || 'https://soft-spawn-back-latest.onrender.com/api/mynipto',
  supabase: {
    url: runtimeConfig?.supabase?.url || 'https://invalid.supabase.co',
    key: runtimeConfig?.supabase?.key || 'invalid-anon-key'
  },
  enableDebugLogs: runtimeConfig?.enableDebugLogs ?? false
};
