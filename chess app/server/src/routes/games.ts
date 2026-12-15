import { Router, type NextFunction, type Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
const VALID_SOURCES = new Set(['local', 'bot', 'analysis']);
const VALID_RESULTS = new Set(['*', '1-0', '0-1', '1/2-1/2']);

router.use(requireAuth);

function parseGameId(rawId: string | string[] | undefined): number | null {
  if (typeof rawId !== 'string') {
    return null;
  }
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const games = await prisma.game.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ games });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseGameId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'Invalid game ID.' });
      return;
    }

    const game = await prisma.game.findUnique({ where: { id } });
    if (!game) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    if (game.userId !== req.userId) {
      res.status(403).json({ error: 'You do not have permission to access this game.' });
      return;
    }

    res.json({ game });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const pgn = typeof req.body?.pgn === 'string' ? req.body.pgn.trim() : '';
    const whitePlayer = typeof req.body?.whitePlayer === 'string' ? req.body.whitePlayer.trim() : '';
    const blackPlayer = typeof req.body?.blackPlayer === 'string' ? req.body.blackPlayer.trim() : '';
    const result =
      typeof req.body?.result === 'string' && req.body.result.trim()
        ? req.body.result.trim()
        : '*';
    const source =
      typeof req.body?.source === 'string' && req.body.source.trim()
        ? req.body.source.trim().toLowerCase()
        : 'local';

    if (!title || title.length > 150) {
      res.status(400).json({ error: 'Title is required and must be 150 characters or fewer.' });
      return;
    }
    if (!pgn) {
      res.status(400).json({ error: 'PGN is required.' });
      return;
    }
    if (!whitePlayer || whitePlayer.length > 80) {
      res.status(400).json({ error: 'White player name is required (max 80 characters).' });
      return;
    }
    if (!blackPlayer || blackPlayer.length > 80) {
      res.status(400).json({ error: 'Black player name is required (max 80 characters).' });
      return;
    }
    if (!VALID_RESULTS.has(result)) {
      res.status(400).json({ error: 'Result must be one of: *, 1-0, 0-1, 1/2-1/2.' });
      return;
    }
    if (!VALID_SOURCES.has(source)) {
      res.status(400).json({ error: 'Source must be one of: local, bot, analysis.' });
      return;
    }

    const game = await prisma.game.create({
      data: {
        title,
        pgn,
        whitePlayer,
        blackPlayer,
        result,
        source,
        userId: req.userId!,
      },
    });

    res.status(201).json({ game });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseGameId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'Invalid game ID.' });
      return;
    }

    const game = await prisma.game.findUnique({ where: { id } });
    if (!game) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    if (game.userId !== req.userId) {
      res.status(403).json({ error: 'You do not have permission to delete this game.' });
      return;
    }

    await prisma.game.delete({ where: { id } });
    res.json({ message: 'Game deleted.', id });
  } catch (err) {
    next(err);
  }
});

export default router;
