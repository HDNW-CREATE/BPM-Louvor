import { z } from 'zod';
import { MAX_BPM, MAX_TAG_LENGTH, MAX_TAGS, MIN_BPM, SONG_TIME_SIGNATURES } from '@/lib/constants';

export const songInfoSchema = z.object({
  title: z.string().trim().min(1, 'Dê um título para o louvor.').max(200, 'Use no máximo 200 caracteres.'),
  artist: z.string().trim().max(200, 'Use no máximo 200 caracteres.'),
  musicalKey: z.string(),
  timeSignature: z.enum(SONG_TIME_SIGNATURES),
  tags: z
    .array(z.string().trim().min(1).max(MAX_TAG_LENGTH, `Cada tag pode ter até ${MAX_TAG_LENGTH} caracteres.`))
    .max(MAX_TAGS, `Use no máximo ${MAX_TAGS} tags.`),
  notes: z.string().max(2000, 'As anotações podem ter até 2000 caracteres.'),
});

export type SongInfoValues = z.infer<typeof songInfoSchema>;

export const songEditSchema = songInfoSchema.extend({
  bpm: z
    .number({ error: 'Informe o BPM.' })
    .min(MIN_BPM, `O BPM precisa ficar entre ${MIN_BPM} e ${MAX_BPM}.`)
    .max(MAX_BPM, `O BPM precisa ficar entre ${MIN_BPM} e ${MAX_BPM}.`),
});

export type SongEditValues = z.infer<typeof songEditSchema>;

export const emptySongInfo = (title = ''): SongInfoValues => ({
  title,
  artist: '',
  musicalKey: '',
  timeSignature: '4/4',
  tags: [],
  notes: '',
});
