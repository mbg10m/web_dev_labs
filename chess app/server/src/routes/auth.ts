import { Router, type NextFunction, type Request, type Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;

function signAuthToken(userId: number): string {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: '7d' });
}

router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (rawUsername.length < 3 || rawUsername.length > 32) {
      res.status(400).json({ error: 'Username must be between 3 and 32 characters.' });
      return;
    }
    if (!EMAIL_REGEX.test(rawEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: rawEmail }, { username: rawUsername }],
      },
      select: { email: true, username: true },
    });

    if (existing) {
      const conflictMessage =
        existing.email === rawEmail
          ? 'An account with this email already exists.'
          : 'This username is already taken.';
      res.status(409).json({ error: conflictMessage });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await prisma.user.create({
      data: {
        username: rawUsername,
        email: rawEmail,
        passwordHash,
      },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
      },
    });

    const token = signAuthToken(user.id);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawEmail || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const userRecord = await prisma.user.findUnique({
      where: { email: rawEmail },
      select: {
        id: true,
        username: true,
        email: true,
        passwordHash: true,
        createdAt: true,
      },
    });

    if (!userRecord) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const passwordValid = await bcrypt.compare(password, userRecord.passwordHash);
    if (!passwordValid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(userRecord.id);
    const user = {
      id: userRecord.id,
      username: userRecord.username,
      email: userRecord.email,
      createdAt: userRecord.createdAt,
    };

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
});

export default router;
