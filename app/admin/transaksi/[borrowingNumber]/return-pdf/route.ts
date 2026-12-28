import { NextResponse } from "next/server";
import { getReturnByNumber } from "@/lib/api/kit-digital";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ borrowingNumber: string }>;
}

/**
 * Resolves the return PDF URL on demand when clicked, avoiding N+1 API calls on the table page.
 */
export async function GET(request: Request, { params }: RouteContext) {
  const { borrowingNumber } = await params;
  const decoded = decodeURIComponent(borrowingNumber);
  const res = await getReturnByNumber(decoded);
  const pdfUrl = res.borrowing?.document?.fileUrl;

  if (pdfUrl) {
    return NextResponse.redirect(pdfUrl);
  }

  return NextResponse.redirect(
    new URL(`/surat/${encodeURIComponent(decoded)}`, request.url)
  );
}
