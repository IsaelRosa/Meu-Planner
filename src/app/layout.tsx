import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./public.css";

export const metadata: Metadata = {
  title: "Meu Planner 2027 — Um ano com propósito",
  description: "Um espaço pessoal para planejar com intenção: hábitos, fé, saúde, família, agenda, projetos e finanças em 2027.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
