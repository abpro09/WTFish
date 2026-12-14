import { notFound } from "next/navigation";
import Workspace from "@/components/Bank";
export const dynamic = "force-dynamic";
export default function Questions() {
  if (!process.env.WTFISH_DATABASE_URL || !process.env.WTFISH_ORIGIN)
    notFound();
  return <Workspace admin={false} />;
}
