import { supabaseAdmin } from "@/lib/supabase";
import MarketingHome from "./MarketingHome";

async function getContent() {
  const db = supabaseAdmin();
  const { data } = await db.from("site_content").select("section,key,value");
  const content: Record<string, Record<string, string>> = {};
  for (const row of data ?? []) {
    if (!content[row.section]) content[row.section] = {};
    content[row.section][row.key] = row.value ?? "";
  }
  return content;
}

export const revalidate = 60; // ISR: revalidate every 60s

export default async function MarketingPage() {
  const content = await getContent();
  return <MarketingHome content={content} />;
}
