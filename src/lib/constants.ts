export const REQUEST_TYPES = [
  "Enrollment",
  "Transcript",
  "Schedule Change",
  "Financial Aid",
  "Records / Verification",
  "Accommodation",
  "Other",
] as const;

export const PRIORITIES = ["Low", "Medium", "High"] as const;
export const STATUSES = ["Pending", "In Progress", "Resolved"] as const;

export type RequestType = (typeof REQUEST_TYPES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB per file
export const MAX_UPLOADS_PER_REQUEST = 5;
