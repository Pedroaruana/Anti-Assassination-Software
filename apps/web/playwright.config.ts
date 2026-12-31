import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  // o CI desenha o 3D por software: trocar de tela pode levar mais que os 5 s padrão
  expect: { timeout: 30_000 },
  use: {
    baseURL: 'http://localhost:4173',
    // usa o Chrome instalado e desenha o WebGL por software, para rodar igual no CI
    channel: 'chrome',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', timeout: 120_000 },
})
