import { z } from "zod";

/**
 * Normalized employee record returned from the HRIS API.
 */
export const EmployeeSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  employeeId: z
    .string()
    .nullish()
    .transform((v) => v ?? ""),
  name: z.string().min(1),
  email: z
    .string()
    .nullish()
    .transform((v) => v ?? ""),
  branch: z
    .string()
    .nullish()
    .transform((v) => v ?? ""),
  department: z
    .string()
    .nullish()
    .transform((v) => v ?? ""),
  job_position: z
    .string()
    .nullish()
    .transform((v) => v ?? ""),
  employee_status: z
    .string()
    .nullish()
    .transform((v) => v ?? ""),
});

export type Employee = z.infer<typeof EmployeeSchema>;

/**
 * Extracts an employee array from common HRIS response envelope shapes.
 */
export function parseEmployeeList(payload: unknown): Employee[] {
  const rawList = extractArray(payload);
  const parsed: Employee[] = [];

  for (const item of rawList) {
    const result = EmployeeSchema.safeParse(item);
    if (result.success) {
      parsed.push(result.data);
    }
  }

  return parsed;
}

function extractArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (Array.isArray(record.data)) {
      return record.data;
    }
    if (record.data && typeof record.data === "object") {
      const nested = record.data as Record<string, unknown>;
      if (Array.isArray(nested.items)) {
        return nested.items;
      }
      if (Array.isArray(nested.employees)) {
        return nested.employees;
      }
    }
    if (Array.isArray(record.items)) {
      return record.items;
    }
    if (Array.isArray(record.employees)) {
      return record.employees;
    }
  }
  return [];
}
