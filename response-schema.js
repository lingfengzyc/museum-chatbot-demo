import { z } from "zod";

export const MuseumResponse = z.object({
  artifactId: z.enum([
    "artifact-koons-play-doh",
    "artifact-dekooning-the-wave",
    "artifact-nick-cave-soundsuit",
    "unknown"
  ]),
  matchConfidence: z.enum(["high", "medium", "low"]),
  answer: z.string(),
  focusId: z.string(),
  avatarState: z.enum(["welcoming", "curious", "uncertain"]),
  effect: z.enum(["none", "confetti"]),
  followUp: z.string()
});
