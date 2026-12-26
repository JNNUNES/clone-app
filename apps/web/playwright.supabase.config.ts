// Precisa de `npx supabase start` e de um build feito com as variaveis do Supabase local.
import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({ ...base, testDir: './e2e-supabase' });
