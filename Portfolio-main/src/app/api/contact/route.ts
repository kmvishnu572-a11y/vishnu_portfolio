import { NextResponse } from "next/server";

const RECIPIENT_EMAIL = "kmvishnu572@gmail.com";
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${RECIPIENT_EMAIL}`;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const { name, email, message } = body as Record<string, unknown>;

  if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string") {
    return NextResponse.json({ error: "Name, email, and message are required." }, { status: 400 });
  }

  const safeName = sanitizeHeader(name);
  const safeEmail = sanitizeHeader(email);
  const trimmedMessage = message.trim();

  if (!safeName || !safeEmail || !trimmedMessage) {
    return NextResponse.json({ error: "Please fill out all fields." }, { status: 400 });
  }

  if (safeName.length > 120 || safeEmail.length > 254 || trimmedMessage.length > 5000) {
    return NextResponse.json({ error: "Input exceeds maximum allowed length." }, { status: 400 });
  }

  if (!EMAIL_REGEX.test(safeEmail)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  const origin = request.headers.get("origin") || "http://localhost:3000";
  const referer = request.headers.get("referer") || `${origin}/`;

  try {
    const response = await fetch(FORMSUBMIT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: origin,
        Referer: referer,
      },
      body: JSON.stringify({
        name: safeName,
        email: safeEmail,
        message: trimmedMessage,
        _subject: `Portfolio Inquiry from ${safeName}`,
        _replyto: safeEmail,
        _captcha: "false",
      }),
    });

    const data = (await response.json().catch(() => null)) as
      | { success?: boolean | string; message?: string }
      | null;

    if (!response.ok || data?.success === false || data?.success === "false") {
      return NextResponse.json(
        {
          error:
            data?.message ||
            "Failed to send message via FormSubmit. Please try again in a moment.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: data?.message || "Message sent!",
    });
  } catch (error) {
    console.error("Failed to send contact email:", error);
    return NextResponse.json(
      { error: "Failed to connect to email service. Please try again later." },
      { status: 500 }
    );
  }
}
