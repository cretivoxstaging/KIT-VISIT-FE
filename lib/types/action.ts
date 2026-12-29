/**
 * Standard discriminated union returned by all Server Actions.
 */
export type ActionResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string; code?: string };
