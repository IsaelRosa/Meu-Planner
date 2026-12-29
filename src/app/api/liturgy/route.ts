import { NextRequest } from "next/server";
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") || "";
  if (!/^2027-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T12:00:00`).getTime())) return Response.json({ error: "Data inválida" }, { status: 400 });
  const [year, month, day] = date.split("-");
  const url = `https://liturgia.up.railway.app/v3/${day}-${month}-${year}`;
  try {
    const result = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6500) });
    if (!result.ok) throw new Error("Calendar unavailable");
    const data = await result.json();
    if (data.data !== `${day}/${month}/${year}` || !Array.isArray(data.celebracoes)) throw new Error("Calendar date mismatch");
    const celebrations = data.celebracoes.filter((c: { liturgia?: unknown }) => typeof c.liturgia === "string") as { liturgia: string; principal?: boolean; cor?: string }[];
    const main = celebrations.find(c => c.principal) || celebrations[0];
    if (!main) throw new Error("No calendar entries");
    const saints = celebrations.filter(c => /sant[oa]|são |s\. |beato|beata|nossa senhora/i.test(c.liturgia));
    return Response.json({ available: true, date, celebration: main.liturgia, saint: saints[0]?.liturgia || null, memorial: main.liturgia.match(/solenidade|festa|memória facultativa|memória/i)?.[0] || null, color: main.cor || null, source: "Liturgia Diária · API comunitária com textos do calendário CNBB", sourceUrl: url });
  } catch {
    return Response.json({ available: false, date, celebration: null, saint: null, memorial: null, source: "Calendário temporariamente indisponível", sourceUrl: "https://www.vaticannews.va/pt/santo-do-dia.html" });
  }
}
