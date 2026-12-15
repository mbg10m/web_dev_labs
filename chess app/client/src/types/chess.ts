export type GameSource = 'local' | 'bot' | 'analysis';

export type GameResult = '*' | '1-0' | '0-1' | '1/2-1/2';

export type AppMode = 'local' | 'bot' | 'analysis' | 'history';

export type BotDifficulty = 'casual' | 'club' | 'master';

export interface User {
  id: number;
  username: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface GameRecord {
  id: number;
  title: string;
  pgn: string;
  whitePlayer: string;
  blackPlayer: string;
  result: string;
  source: string;
  userId: number;
  createdAt: string;
}

export interface CreateGamePayload {
  title: string;
  pgn: string;
  whitePlayer: string;
  blackPlayer: string;
  result: GameResult;
  source: GameSource;
}
