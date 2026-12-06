import type { room } from "../src/db/schema";

export const roomSeed: (typeof room.$inferInsert)[] = [
  { roomId: 1, building: "Ivey Business School", roomNumber: "1180", capacity: 120 },
  { roomId: 2, building: "Ivey Business School", roomNumber: "2135", capacity: 40 },
  { roomId: 3, building: "Alumni Hall", roomNumber: "150", capacity: 200 },
];
