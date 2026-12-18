import { NextResponse } from "next/server";
import { fetchRepoHead, RepoError } from "@/lib/github";
import { clientIp, createRateLimiter } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 30;

const rateLimited = createRateLimiter(60);

/** Returns the repo's latest commit so the client can skip a full regeneration. */
export async function POST(request: Request) {
  if (rateLimited(clientIp(request))) {
    return NextResponse.json(
      { error: "That's a lot of checks for one hour. Please try again a little later. ⏳" },
      { status: 429 },
    );
  }
  let body: { repoUrl?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "That request didn't look right. Please try again. 🛠️" },
      { status: 400 },
    );
  }
  try {
    const head = await fetchRepoHead(typeof body.repoUrl === "string" ? body.repoUrl : "");
    return NextResponse.json(head);
  } catch (err) {
    if (err instanceof RepoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Something unexpected happened while checking the repository. Please try again. 🔄" },
      { status: 500 },
    );
  }
}
