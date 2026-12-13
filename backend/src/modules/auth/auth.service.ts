import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { ConflictError } from "../../errors.js";
import { toPublicUser, type AuthRepository, type PublicUser } from "./auth.repository.js";
import type { RegisterInput } from "./auth.validator.js";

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

    const token = jwt.sign(
      { sub: user.id, role: user.role },
      this.jwtConfig.secret,
      { expiresIn: this.jwtConfig.expiresIn as jwt.SignOptions["expiresIn"] },
    );

    return {
      token,
      user: toPublicUser(user),
    };
  }
}
