import type { judgeAssignment } from "../src/db/schema";

const at = (time: string) => new Date(`2026-03-14T${time}Z`);

// Assignment 12 is still pending (no score yet).
export const judgeAssignmentSeed: (typeof judgeAssignment.$inferInsert)[] = [
  { assignmentId: 1, judgeId: 12, presentationId: 1, score: 84, comment: "Clear problem framing.", submittedAt: at("09:40:00") },
  { assignmentId: 2, judgeId: 13, presentationId: 1, score: 79, comment: "Recommendations were a bit rushed.", submittedAt: at("09:42:00") },
  { assignmentId: 3, judgeId: 12, presentationId: 2, score: 91, comment: "Excellent financial model.", submittedAt: at("10:20:00") },
  { assignmentId: 4, judgeId: 13, presentationId: 2, score: 88, comment: null, submittedAt: at("10:21:00") },
  { assignmentId: 5, judgeId: 14, presentationId: 3, score: 76, comment: "Good idea, weak validation.", submittedAt: at("09:55:00") },
  { assignmentId: 6, judgeId: 15, presentationId: 3, score: 81, comment: null, submittedAt: at("09:57:00") },
  { assignmentId: 7, judgeId: 14, presentationId: 4, score: 70, comment: "Ran over time.", submittedAt: at("10:35:00") },
  { assignmentId: 8, judgeId: 15, presentationId: 4, score: 74, comment: null, submittedAt: at("10:36:00") },
  { assignmentId: 9, judgeId: 12, presentationId: 5, score: 86, comment: "Strong improvement from round 1.", submittedAt: at("14:40:00") },
  { assignmentId: 10, judgeId: 15, presentationId: 5, score: 83, comment: null, submittedAt: at("14:41:00") },
  { assignmentId: 11, judgeId: 12, presentationId: 6, score: 93, comment: "Best presentation of the day.", submittedAt: at("15:20:00") },
  { assignmentId: 12, judgeId: 15, presentationId: 6, score: null, comment: null, submittedAt: null },
];
