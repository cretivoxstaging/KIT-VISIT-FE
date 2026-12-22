import { getHrisEnv } from "@/lib/config/env";
import { parseEmployeeList, type Employee } from "@/lib/schemas/employee";

export interface HrisSearchResult {
  employees: Employee[];
  error?: string;
  statusCode?: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedDirectory: {
  employees: Employee[];
  expiresAt: number;
} | null = null;

/**
 * Fetches and caches the HRIS employee directory on the server for 5 minutes.
 * Strips non-essential fields so only lookup metadata is kept/passed to UI.
 */
export async function getEmployeeDirectory(): Promise<HrisSearchResult> {
  const now = Date.now();
  if (cachedDirectory && cachedDirectory.expiresAt > now) {
    return { employees: cachedDirectory.employees };
  }

  const { baseUrl, token } = getHrisEnv();

  if (!baseUrl) {
    return {
      employees: [],
      error: "HRIS_API_BASE_URL belum dikonfigurasi di environment server.",
      statusCode: 500,
    };
  }

  if (!token) {
    return {
      employees: [],
      error: "HRIS_API_TOKEN belum dikonfigurasi di environment server.",
      statusCode: 500,
    };
  }

  try {
    const response = await fetch(`${baseUrl}/api/v1/employee`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return {
        employees: [],
        statusCode: response.status,
        error:
          response.status === 401 || response.status === 403
            ? `Akses HRIS ditolak (${response.status}). Periksa HRIS_API_TOKEN di .env.local.`
            : `Gagal memuat data HRIS (${response.status}).`,
      };
    }

    const json: unknown = await response.json();
    const employees = parseEmployeeList(json)
      .filter(
        (emp) => emp.employee_status.trim().toLowerCase() !== "resign"
      )
      .map((emp) => ({
        id: emp.id,
        employeeId: emp.employeeId,
        name: emp.name,
        email: emp.email,
        branch: emp.branch,
        department: emp.department,
        job_position: "",
        employee_status: emp.employee_status,
      }));

    if (employees.length > 0) {
      cachedDirectory = {
        employees,
        expiresAt: now + CACHE_TTL_MS,
      };
    }

    return { employees };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Koneksi ke HRIS API gagal.";
    return {
      employees: [],
      error: `Tidak dapat terhubung ke HRIS API (${message}).`,
    };
  }
}

/**
 * Searches employees by name using the cached HRIS directory for fast responses.
 */
export async function searchEmployeesByName(
  query: string
): Promise<HrisSearchResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { employees: [] };
  }

  const directory = await getEmployeeDirectory();
  if (directory.error) {
    return directory;
  }

  const normalizedQuery = trimmed.toLowerCase();
  const filtered = directory.employees.filter((emp) =>
    emp.name.toLowerCase().includes(normalizedQuery)
  );

  return { employees: filtered.slice(0, 20) };
}
