import { NextResponse } from "next/server";

const BACKEND_BASE_URL =
  process.env.API_BASE_URL?.replace(/\/$/, "") ??
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://127.0.0.1:8000";

export async function GET() {
  try {
    const response = await fetch(`${BACKEND_BASE_URL}/logs`, {
      cache: "no-store",
    });

    const text = await response.text();
    const data = text ? (JSON.parse(text) as unknown) : [];

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to load audit logs from backend." },
        { status: response.status },
      );
    }

    return NextResponse.json(Array.isArray(data) ? data : []);
  } catch {
    return NextResponse.json(
      {
        error:
          "Could not reach the backend service. Make sure the FastAPI server is running on port 8000.",
      },
      { status: 503 },
    );
  }
}
