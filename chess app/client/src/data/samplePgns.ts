export interface SamplePgn {
  id: string;
  title: string;
  subtitle: string;
  white: string;
  black: string;
  result: string;
  pgn: string;
}

export const SAMPLE_PGNS: SamplePgn[] = [
  {
    id: 'opera-game',
    title: 'The Opera Game (Morphy, 1858)',
    subtitle: 'Rapid development & tactical brilliance',
    white: 'Paul Morphy',
    black: 'Duke Karl / Count Isouard',
    result: '1-0',
    pgn: `[Event "Paris Opera"]
[Site "Paris FRA"]
[Date "1858.11.02"]
[White "Paul Morphy"]
[Black "Duke Karl / Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
  },
  {
    id: 'scholars-defense',
    title: 'Italian Game: Fried Liver Counter',
    subtitle: 'Sharp tactical skirmish in the opening',
    white: 'White Player',
    black: 'Black Player',
    result: '0-1',
    pgn: `[Event "Casual Game"]
[White "White Player"]
[Black "Black Player"]
[Result "0-1"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Be2 h6 9. Nf3 e4 10. Ne5 Bd6 11. d4 exd3 12. Nxd3 Qc7 13. h3 O-O 14. O-O Re8 15. Nc3 Nc4 16. Bf3 Bf5 0-1`,
  },
  {
    id: 'queens-gambit',
    title: "Queen's Gambit Declined Mini-Game",
    subtitle: 'Classical center control & kingside attack',
    white: 'Jose Raul Capablanca',
    black: 'Ossip Bernstein',
    result: '1-0',
    pgn: `[Event "Exhibition"]
[White "Jose Raul Capablanca"]
[Black "Ossip Bernstein"]
[Result "1-0"]

1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 Nbd7 6. Nf3 O-O 7. Rc1 b6 8. cxd5 exd5 9. Qa4 Bb7 10. Ba6 Bxa6 11. Qxa6 c5 12. Bxf6 Nxf6 13. dxc5 bxc5 14. O-O Qb6 15. Qe2 c4 16. Rfd1 Rfd8 17. Nd4 Bb4 18. b3 Rac8 19. bxc4 dxc4 20. Rc2 Bxc3 21. Rxc3 Nd5 22. Rc2 c3 23. Rdc1 Rc5 24. Nb3 Rc7 25. Nd4 Rc5 1-0`,
  },
];
