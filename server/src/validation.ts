import { z } from "zod";

export const LocationPayloadSchema = z.object({
  latitude: z.number().finite(),
  longitude: z.number().finite(),
  horizontalAccuracy: z.number().finite().optional().nullable().transform((v) => (v == null ? undefined : v)),
  altitude: z.number().finite().optional().nullable().transform((v) => (v == null ? undefined : v)),
  speed: z.number().finite().optional().nullable().transform((v) => (v == null ? undefined : v)),
  course: z.number().finite().optional().nullable().transform((v) => (v == null ? undefined : v)),
  timestampISO8601: z.string().min(1),
  deviceId: z.string().min(1)
});

export type LocationPayload = z.infer<typeof LocationPayloadSchema>;

export function parseISODate(iso: string): Date {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    throw new Error("Invalid timestampISO8601");
  }
  return d;
}

