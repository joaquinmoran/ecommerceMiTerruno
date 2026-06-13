import { UserRepository } from '../repositories/user.repository';
import { RefreshTokenRepository } from '../repositories/refresh-token.repository';
import { RegisterDto, LoginDto } from '../dto/auth.dto';
import { hashPassword, comparePassword } from '../utils/bcrypt';
import { signAccessToken, signRefreshToken, verifyRefreshToken, getRefreshTokenExpiryDate } from '../utils/jwt';
import { ConflictError, UnauthorizedError } from '../utils/errors';
import { PublicUser } from '../models/user.model';

// Par de tokens devuelto en login y refresh
export interface AuthTokens {
  accessToken: string;  // Token de corta duración (15min), usado en cada request
  refreshToken: string; // Token de larga duración (7d), usado para obtener nuevos access tokens
}

// Respuesta completa de autenticación: incluye datos del usuario y ambos tokens
export interface AuthResponse {
  user: PublicUser;
  tokens: AuthTokens;
}

/**
 * Servicio de autenticación.
 * Maneja el ciclo de vida completo de sesiones: registro, login, renovación de tokens y logout.
 * Los refresh tokens se persisten en BD para poder revocarlos individualmente.
 */
export class AuthService {
  constructor(
    private userRepo = new UserRepository(),
    private tokenRepo = new RefreshTokenRepository()
  ) {}

  /**
   * Registra un nuevo usuario con rol 'customer'.
   * Verifica que el email no esté en uso antes de crear la cuenta.
   * Devuelve el usuario creado y los tokens de sesión.
   */
  async register(dto: RegisterDto): Promise<AuthResponse> {
    const exists = await this.userRepo.emailExists(dto.email);
    if (exists) throw new ConflictError('Email already registered');

    const passwordHash = await hashPassword(dto.password);
    const user = await this.userRepo.create({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
    });

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    // Se elimina el hash antes de devolver el usuario al cliente
    const { passwordHash: _, ...publicUser } = user;

    return { user: publicUser, tokens };
  }

  /**
   * Autentica al usuario con email y contraseña.
   * El mensaje de error es genérico ("Invalid credentials") para no revelar
   * si el email existe o no (previene enumeración de usuarios).
   */
  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.userRepo.findByEmail(dto.email);
    if (!user || !user.isActive) throw new UnauthorizedError('Invalid credentials');

    const passwordMatch = await comparePassword(dto.password, user.passwordHash);
    if (!passwordMatch) throw new UnauthorizedError('Invalid credentials');

    const tokens = await this.generateTokens(user.id, user.email, user.role);
    const { passwordHash: _, ...publicUser } = user;

    return { user: publicUser, tokens };
  }

  /**
   * Rota el refresh token: invalida el token recibido y genera un nuevo par.
   * La rotación limita la ventana de exposición si un refresh token es robado.
   * Verifica tanto la firma JWT como la existencia en BD (para detectar tokens revocados).
   */
  async refresh(refreshToken: string): Promise<AuthTokens> {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Verificación en BD: si no existe, fue revocado (logout) o es un token fabricado
    const storedToken = await this.tokenRepo.findByToken(refreshToken);
    if (!storedToken) throw new UnauthorizedError('Refresh token not recognized');

    const user = await this.userRepo.findById(payload.sub);
    if (!user || !user.isActive) throw new UnauthorizedError('User not found or inactive');

    // Elimina el token antiguo antes de generar el nuevo (rotación)
    await this.tokenRepo.deleteByToken(refreshToken);
    return this.generateTokens(user.id, user.email, user.role);
  }

  // Invalida el refresh token en BD. El access token sigue siendo válido hasta que expire.
  async logout(refreshToken: string): Promise<void> {
    await this.tokenRepo.deleteByToken(refreshToken);
  }

  /**
   * Genera y persiste un nuevo par de tokens (access + refresh).
   * El refresh token se guarda en BD con su fecha de expiración.
   */
  private async generateTokens(userId: string, email: string, role: string): Promise<AuthTokens> {
    const payload = { sub: userId, email, role };
    const accessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);
    const expiresAt = getRefreshTokenExpiryDate();
    await this.tokenRepo.create(userId, newRefreshToken, expiresAt);
    return { accessToken, refreshToken: newRefreshToken };
  }
}
