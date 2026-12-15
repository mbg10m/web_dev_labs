import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AuthRequest extends Request {
  userId?: number;
}

interface TokenPayload {
  userId: number;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Provide a Bearer token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof (decoded as TokenPayload).userId !== 'number'
    ) {
      res.status(401).json({ error: 'Invalid authentication token.' });
      return;
    }

    req.userId = (decoded as TokenPayload).userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
