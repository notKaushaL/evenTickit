import { Prisma, type PrismaClient, type Role } from "../../generated/prisma/client.js";
import { ConflictError } from "../../errors.js";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: "USER";
}

export interface AuthRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  createUser(data: CreateUserData): Promise<UserRecord>;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

export class PrismaAuthRepository implements AuthRepository {
  constructor(private readonly db: PrismaClient) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.db.user.findUnique({ where: { email } });
  }

  async createUser(data: CreateUserData): Promise<UserRecord> {
    try {
      return await this.db.user.create({ data });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictError("An account with this email already exists");
      }
      throw err;
    }
  }
}
