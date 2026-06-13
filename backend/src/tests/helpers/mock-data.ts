/**
 * Datos de prueba centralizados.
 * Todos los test files importan de aquí para mantener consistencia:
 * si cambia un modelo, solo hay que actualizar este archivo.
 */
import { ADMIN_ID, CUSTOMER_ID } from './auth.helper';

export const mockPublicUser = {
  id: CUSTOMER_ID,
  email: 'customer@test.com',
  firstName: 'Test',
  lastName: 'Customer',
  phone: null,
  role: 'customer' as const,
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockPublicAdmin = {
  id: ADMIN_ID,
  email: 'admin@test.com',
  firstName: 'Test',
  lastName: 'Admin',
  phone: null,
  role: 'admin' as const,
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockCategory = {
  id: 'cat-uuid-1111-1111-1111-111111111111',
  name: 'Vinos Tintos',
  slug: 'vinos-tintos',
  description: 'Los mejores vinos tintos',
  parentId: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockCategoryWithChildren = { ...mockCategory, children: [] };

export const mockProduct = {
  id: 'prod-uuid-1111-1111-1111-111111111111',
  name: 'Malbec Reserva 2020',
  description: 'Excelente Malbec de Mendoza con notas de ciruela y chocolate',
  price: 1500,
  stock: 100,
  sku: 'MAL-RES-2020',
  winery: 'Catena Zapata',
  grapeVariety: 'Malbec',
  region: 'Mendoza',
  vintageYear: 2020,
  alcoholContent: 14.5,
  volumeMl: 750,
  categoryId: 'cat-uuid-1111-1111-1111-111111111111',
  isActive: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  images: [],
  category: null,
  averageRating: 4.5,
  reviewCount: 10,
};

export const mockProductImage = {
  id: 'img-uuid-1111',
  productId: 'prod-uuid-1111-1111-1111-111111111111',
  url: 'https://example.com/wine.jpg',
  altText: 'Malbec Reserva',
  isPrimary: true,
  sortOrder: 0,
  createdAt: new Date('2024-01-01'),
};

export const mockCartItem = {
  id: 'ci-uuid-1111',
  cartId: 'cart-uuid-1111',
  productId: 'prod-uuid-1111-1111-1111-111111111111',
  quantity: 2,
  productName: 'Malbec Reserva 2020',
  productPrice: 1500,
  productStock: 100,
  productImageUrl: null,
  subtotal: 3000,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockCart = {
  id: 'cart-uuid-1111',
  userId: CUSTOMER_ID,
  items: [mockCartItem],
  total: 3000,
  itemCount: 2,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockAddress = {
  id: 'addr-uuid-1111-1111-1111-111111111111',
  userId: CUSTOMER_ID,
  label: 'Casa',
  street: 'Av. Corrientes 1234',
  city: 'Buenos Aires',
  state: 'CABA',
  country: 'Argentina',
  zipCode: '1043',
  isDefault: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockOrder = {
  id: 'order-uuid-1111-1111-1111-111111111111',
  userId: CUSTOMER_ID,
  status: 'pending',
  subtotal: 3000,
  discountAmount: 0,
  shippingCost: 500,
  total: 3500,
  discountId: null,
  shippingAddressId: 'addr-uuid-1111-1111-1111-111111111111',
  billingAddressId: 'addr-uuid-1111-1111-1111-111111111111',
  notes: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockOrderWithItems = {
  ...mockOrder,
  items: [
    {
      id: 'oi-uuid-1111',
      orderId: 'order-uuid-1111-1111-1111-111111111111',
      productId: 'prod-uuid-1111-1111-1111-111111111111',
      productName: 'Malbec Reserva 2020',
      quantity: 2,
      unitPrice: 1500,
      subtotal: 3000,
    },
  ],
  shippingAddress: {
    street: 'Av. Corrientes 1234',
    city: 'Buenos Aires',
    state: 'CABA',
    country: 'Argentina',
    zipCode: '1043',
  },
};

export const mockDiscount = {
  id: 'disc-uuid-1111-1111-1111-111111111111',
  code: 'TEST10',
  description: '10% de descuento en toda la tienda',
  type: 'percentage' as const,
  value: 10,
  minOrderAmount: null,
  maxUses: null,
  usesCount: 0,
  isActive: true,
  startsAt: null,
  expiresAt: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockPayment = {
  id: 'pay-uuid-1111-1111-1111-111111111111',
  orderId: 'order-uuid-1111-1111-1111-111111111111',
  method: 'credit_card' as const,
  status: 'completed' as const,
  amount: 3500,
  gatewayRef: 'gw-ref-abc123',
  gatewayResponse: { status: 'approved', code: '00' },
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockReview = {
  id: 'rev-uuid-1111-1111-1111-111111111111',
  userId: CUSTOMER_ID,
  productId: 'prod-uuid-1111-1111-1111-111111111111',
  rating: 5,
  comment: 'Excelente vino, muy recomendable para maridaje con carnes rojas.',
  isVerifiedPurchase: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

export const mockTokens = {
  accessToken: 'mock.access.jwt.token',
  refreshToken: 'mock.refresh.jwt.token',
};

export const mockPaginationMeta = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
};
