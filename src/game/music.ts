// Every tune in the game. One bar is eight eighth notes; a dot is a rest and a dash holds the note before it.

export type SongId = 'village' | 'villageNight' | 'beach' | 'forest' | 'forestNight' | 'ember' | 'frost' | 'boss';
export type Voice = 'lute' | 'flute' | 'bell' | 'horn';

export interface Song {
  bpm: number;
  chords: string[];
  lead: string[];
  voice: Voice;
  /** Chord tones to pluck underneath, by number. */
  arp: string;
  arpVoice: Voice;
  /** Kick, snare, hat and tom, one letter per eighth. */
  drums?: string;
  /** How loud the held chords are. */
  pad: number;
}

export const SONGS: Record<SongId, Song> = {
  village: {
    bpm: 100, voice: 'flute', arp: '0.2.1.2.', arpVoice: 'lute', pad: 0.35, drums: 'k.h.s.h.',
    chords: ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Bb', 'F', 'Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'F', 'F'],
    lead: [
      'C5 - A4 C5 F5 - E5 D5', 'C5 - - G4 A4 - G4 -', 'F4 - A4 D5 C5 - A4 -', 'G4 - F4 G4 A4 - - .',
      'C5 - A4 C5 F5 - G5 F5', 'E5 - C5 - D5 - E5 -', 'F5 - D5 Bb4 C5 - A4 G4', 'F4 - - - . . . .',
      'D5 - F5 - Bb5 - A5 G5', 'G5 - E5 - C5 - - -', 'A4 C5 E5 - D5 C5 A4 -', 'D5 - - - . . A4 C5',
      'Bb4 - D5 - G5 - F5 D5', 'E5 - D5 - C5 - Bb4 G4', 'A4 - G4 A4 F4 - - -', '. . . . . . . .',
    ],
  },
  villageNight: {
    bpm: 72, voice: 'bell', arp: '0..1..2.', arpVoice: 'lute', pad: 0.6,
    chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Bb', 'F'],
    lead: [
      'A4 - - C5 - - F5 -', 'E5 - D5 - - - . .', 'D5 - - F5 - - Bb4 -', 'C5 - - - . . . .',
      'A4 - - C5 - - F5 -', 'G5 - E5 - - - . .', 'D5 - C5 - Bb4 - G4 -', 'F4 - - - . . . .',
    ],
  },
  beach: {
    bpm: 92, voice: 'lute', arp: '0.12.1.2', arpVoice: 'lute', pad: 0.3, drums: 'k..hs.h.',
    chords: ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G'],
    lead: [
      'E5 . G5 E5 . D5 C5 .', 'A4 . C5 . E5 - - .', 'F5 . A5 F5 . E5 C5 .', 'D5 - - . . . G4 B4',
      'C5 . E5 G5 . A5 G5 .', 'E5 . D5 . B4 - - .', 'A4 . C5 F5 . E5 D5 .', 'D5 . B4 . G4 - - .',
    ],
  },
  forest: {
    bpm: 108, voice: 'flute', arp: '0121.121', arpVoice: 'lute', pad: 0.4, drums: 'k..ts..h',
    chords: ['Dm', 'G', 'Dm', 'C', 'F', 'C', 'G', 'Dm'],
    lead: [
      'D5 - E5 F5 - E5 D5 A4', 'B4 - D5 G5 - - F5 E5', 'F5 - E5 D5 - A4 - C5', 'E5 - - - . . . .',
      'A5 - G5 F5 - C5 - F5', 'G5 - E5 C5 - - D5 E5', 'D5 - B4 G4 - B4 D5 F5', 'E5 - D5 - - - . .',
    ],
  },
  forestNight: {
    bpm: 80, voice: 'flute', arp: '0...2...', arpVoice: 'bell', pad: 0.75,
    chords: ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'Gm', 'Dm'],
    lead: [
      'A4 - - - D5 - E5 -', 'F5 - - - D5 - - -', 'Bb4 - - A4 G4 - - -', 'A4 - - - C#5 - - -',
      'D5 - - - F5 - G5 -', 'A5 - - F5 D5 - - -', 'G4 - - Bb4 A4 - G4 -', 'D4 - - - - - . .',
    ],
  },
  ember: {
    bpm: 84, voice: 'horn', arp: '0..0.0..', arpVoice: 'lute', pad: 0.8, drums: 't..t..t.',
    chords: ['Em', 'F', 'Em', 'Dm', 'Em', 'F', 'G', 'Em'],
    lead: [
      'E4 - - - F4 - E4 -', 'C4 - - - - - . .', 'E4 - G4 - B4 - A4 -', 'F4 - - - - - . .',
      'B4 - - - C5 - B4 -', 'A4 - F4 - - - . .', 'G4 - - B4 D5 - C5 -', 'B4 - - - - - . .',
    ],
  },
  frost: {
    bpm: 76, voice: 'bell', arp: '0.1.2.3.', arpVoice: 'bell', pad: 0.7,
    chords: ['Bm', 'G', 'D', 'A', 'Bm', 'Em', 'G', 'F#m'],
    lead: [
      'F#5 - - D5 - - B4 -', 'B4 - D5 - - - . .', 'A5 - - F#5 - - D5 -', 'C#5 - E5 - - - . .',
      'F#5 - - B5 - - A5 -', 'G5 - E5 - - - . .', 'D5 - - B4 - - G4 -', 'A4 - C#5 - - - . .',
    ],
  },
  boss: {
    bpm: 144, voice: 'horn', arp: '00100120', arpVoice: 'lute', pad: 0.5, drums: 'khthskhs',
    chords: ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'A', 'F', 'C', 'Gm', 'Dm', 'Bb', 'C', 'A', 'A'],
    lead: [
      'D4 - - D4 F4 - E4 D4', 'A4 - - - G4 - F4 -', 'D4 - - F4 Bb4 - A4 -', 'G4 - E4 - C4 - - -',
      'D4 - - D4 F4 - G4 A4', 'D5 - - - C5 - A4 -', 'Bb4 - - G4 D5 - C5 Bb4', 'A4 - - - C#5 - - -',
      'C5 - A4 - F4 - A4 C5', 'E5 - - D5 C5 - G4 -', 'Bb4 - D5 - G5 - F5 D5', 'F5 - E5 - D5 - - -',
      'D5 - Bb4 - F4 - Bb4 D5', 'E5 - C5 - G4 - C5 E5', 'C#5 - - - E5 - - -', 'A4 - B4 - C#5 - E5 -',
    ],
  },
};

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const shift = (mark: string | undefined) => (mark === '#' ? 1 : mark === 'b' ? -1 : 0);
export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function readNote(name: string): number {
  const [, letter, mark, octave] = /^([A-G])([#b]?)(\d)$/.exec(name)!;
  return NOTE[letter] + shift(mark) + (Number(octave) + 1) * 12;
}

/** The three notes of a chord, starting between C3 and B3. */
export function readChord(name: string): [number, number, number] {
  const [, letter, mark, minor] = /^([A-G])([#b]?)(m?)$/.exec(name)!;
  const root = 48 + NOTE[letter] + shift(mark);
  return [root, root + (minor ? 3 : 4), root + 7];
}

const bars = new Map<string, Array<{ step: number; midi: number; length: number }>>();

/** The notes of one written bar, with their lengths in eighths. */
export function readBar(text: string) {
  const known = bars.get(text);
  if (known) return known;
  const notes: Array<{ step: number; midi: number; length: number }> = [];
  text.split(' ').forEach((mark, step) => {
    if (mark === '-') {
      if (notes.length) notes[notes.length - 1].length += 1;
    } else if (mark !== '.') notes.push({ step, midi: readNote(mark), length: 1 });
  });
  bars.set(text, notes);
  return notes;
}
