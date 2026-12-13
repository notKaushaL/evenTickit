import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { ConflictError, UnauthorizedError } from "../../errors.js";
import { toPublicUser, type AuthRepository, type PublicUser, type UserRecord } from "./auth.repository.js";
import type { LoginInput, RegisterInput } from "./auth.validator.js";

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
}

const BCRYPT_SALT_ROUNDS = 10;

export class AuthService {
  constructor(
    private readonly authRepo: AuthRepository,
    private readonly jwtConfig: JwtConfig,
  ) {}

  private signToken(user: UserRecord): string {
    return jwt.sign(
      { sub: user.id, role: user.role },
      this.jwtConfig.secret,
      { expiresIn: this.jwtConfig.expiresIn as jwt.SignOptions["expiresIn"] },
    );
  }

  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.authRepo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
    const user = await this.authRepo.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: "USER",
    });

    return {
      token: this.signToken(user),
      user: toPublicUser(user),
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.authRepo.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError("Invalid email or password");
    }

    return {
      token: this.signToken(user),
      user: toPublicUser(user),
    };
  }
}
