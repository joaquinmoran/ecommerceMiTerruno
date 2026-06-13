import type { Config } from 'jest';

/**
 * Configuración de Jest para WinesAPI.
 * - ts-jest compila TypeScript en memoria, sin necesidad de un paso de build previo.
 * - setupFiles carga las variables de entorno antes de que cualquier módulo de la app sea importado.
 * - forceExit evita que el proceso quede colgado por el pool de conexiones de pg (creado al importar el módulo de BD).
 */
const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['<rootDir>/src/tests/**/*.test.ts'],
  setupFiles: ['<rootDir>/src/tests/setup.ts'],
  clearMocks: true,
  forceExit: true,
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/tests/**',
    '!src/index.ts',
  ],
  coverageReporters: ['text', 'lcov'],
};

export default config;