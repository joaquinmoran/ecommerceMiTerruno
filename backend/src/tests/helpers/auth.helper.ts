import jwt from 'jsonwebtoken';

/**
 * Secret idéntico al definido en setup.ts.
 * El middleware 'authenticate' verifica los tokens con env.jwt.accessSecret,
 * que en tests apunta a este mismo valor.
 */
const ACCESS_SECRET = 'test-access-secret-at-least-32-chars-long!!';

// IDs fijos para que los tests sean deterministas y referenciables desde mock-data.ts
export const ADMIN_ID = '11111111-1111-1111-1111-111111111111';
export const CUSTOMER_ID = '22222222-2222-2222-2222-222222222222';
export const OTHER_CUSTOMER_ID = '33333333-3333-3333-3333-333333333333';

/** Genera un access token válido para usar en cabeceras Authorization: Bearer <token> */
export function makeToken(sub: string, role: 'admin' | 'customer'): string {
  return jwt.sign(
    { sub, email: `${role}@test.com`, role },
    ACCESS_SECRET,
    { expiresIn: '1h' }
  );
}

// Tokens pre-generados para reutilizar en todos los archivos de test
export const adminToken = makeToken(ADMIN_ID, 'admin');
export const customerToken = makeToken(CUSTOMER_ID, 'customer');
export const otherCustomerToken = makeToken(OTHER_CUSTOMER_ID, 'customer');