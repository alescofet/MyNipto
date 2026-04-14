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
  production: false,
  apiUrl: runtimeConfig?.apiUrl || 'https://soft-spawn-back-latest.onrender.com/api/mynipto',
  supabase: {
    url: runtimeConfig?.supabase?.url || 'https://ohktvlmvoptzbtjdosex.supabase.co',
    key: runtimeConfig?.supabase?.key || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oa3R2bG12b3B0emJ0amRvc2V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA1NzcwNzcsImV4cCI6MjA4NjE1MzA3N30.onqdxfV2gq6peyMoakEivQnOUsE1BBWh43tBHCQ1XZg'
  },
  enableDebugLogs: runtimeConfig?.enableDebugLogs ?? false
};
