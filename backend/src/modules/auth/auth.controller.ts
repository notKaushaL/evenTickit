import type { NextFunction, Request, Response } from "express";
import type { AuthService } from "./auth.service.js";
import { validateRegisterInput } from "./auth.validator.js";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = validateRegisterInput(req.body);
      const result = await this.authService.register(input);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };
}
