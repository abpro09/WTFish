import { NextRequest, NextResponse } from "next/server";
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { query } from "@/lib/bank/store";
import { hash } from "@/lib/bank/model";
import { action } from "@/lib/bank/actions";
export const dynamic = "force-dynamic";
const cookie = "fish_session";
const enabled = () =>
  !!process.env.WTFISH_DATABASE_URL && !!process.env.WTFISH_ORIGIN;
async function current(req: NextRequest) {
  const token = req.cookies.get(cookie)?.value;
  if (!token) return;
  return (
    await query(
      "select u.id,u.name,u.admin from fish.users u join fish.sessions s on u.id=s.owner where hash=$1 and expires>now()",
      [hash(token)],
    )
  )[0];
}
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get("asset");
  if (!enabled() || !key || !/^\w{64}$/.test(key) || !(await current(req)))
    return new Response(null, { status: 404 });
  const [asset] = await query("select data from fish.assets where hash=$1", [
    key,
  ]);
  return asset
    ? new Response(asset.data, {
        headers: {
          "Content-Type": "image/png",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, max-age=3600",
        },
      })
    : new Response(null, { status: 404 });
}
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
export async function POST(req: NextRequest) {
  if (
    !enabled() ||
    req.headers.get("origin") !== process.env.WTFISH_ORIGIN ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Unavailable", 403);
  try {
    if (Number(req.headers.get("content-length")) > 4200000)
      return fail("Split the import into smaller files", 413);
    const b = await req.json();
    if (b.op === "login" || b.op === "register") {
      const name = z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9_-]{3,40}$/)
        .parse(b.name);
      const pass = z.string().min(12).max(128).parse(b.pass);
      const [limit] = await query(
        `insert into fish.limits as l values($1,1,now()+interval '10 minutes') on conflict(key) do update set hits=case when l.until_at<now() then 1 else l.hits+1 end,until_at=case when l.until_at<now() then excluded.until_at else l.until_at end returning hits`,
        [hash(name)],
      );
      if (limit.hits > 12) return fail("Try again in ten minutes", 429);
      let [u] = await query("select * from fish.users where name=$1", [name]);
      const salt = u?.password.split(":")[0] || randomBytes(16).toString("hex");
      const digest = (await promisify(scrypt)(pass, salt, 64)) as Buffer;
      if (b.op === "register" && !u) {
        [u] = await query(
          "insert into fish.users(id,name,password) values($1,$2,$3) returning *",
          [randomUUID(), name, salt + ":" + digest.toString("hex")],
        );
      } else if (
        !u ||
        b.op === "register" ||
        !timingSafeEqual(digest, Buffer.from(u.password.split(":")[1], "hex"))
      )
        return fail(
          "Check your username and password or select another name",
          401,
        );
      const token = randomBytes(32).toString("hex");
      await query(
        "insert into fish.sessions values($1,$2,now()+interval '7 days')",
        [hash(token), u.id],
      );
      const res = NextResponse.json({ name, admin: u.admin });
      res.cookies.set(cookie, token, {
        httpOnly: true,
        secure: process.env.WTFISH_ORIGIN?.startsWith("https:"),
        sameSite: "lax",
        maxAge: 604800,
        path: "/",
      });
      return res;
    }
    const user = await current(req);
    if (b.op === "me")
      return NextResponse.json(
        user ? { name: user.name, admin: user.admin } : null,
      );
    if (!user) return fail("Sign in again", 401);
    if (b.op === "logout") {
      await query("delete from fish.sessions where hash=$1", [
        hash(req.cookies.get(cookie)!.value),
      ]);
      const out = NextResponse.json({});
      out.cookies.delete(cookie);
      return out;
    }
    return NextResponse.json(await action(query, user, b));
  } catch (e: any) {
    if (e.code) console.error("Bank request failed", e.code);
    if (e instanceof z.ZodError)
      return fail(e.issues[0].path.join(".") + " • " + e.issues[0].message);
    if (e.code === "23505") return fail("A matching record already exists");
    if (e.code || e instanceof SyntaxError)
      return fail("Check the input format or database configuration");
    return fail(e.message?.slice(0, 200) || "Unable to complete request");
  }
}
