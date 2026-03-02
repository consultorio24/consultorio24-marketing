import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Consultorio24 — Telemedicina para México",
  description:
    "La plataforma de telemedicina diseñada para médicos, psicólogos, terapeutas y nutriólogos en México. Sin mensualidades, sin sorpresas.",
  openGraph: {
    title: "Consultorio24 — Telemedicina para México",
    description:
      "Atiende a más pacientes y olvídate de la agenda y la cobranza.",
    url: "https://consultorio24.com",
    siteName: "Consultorio24",
    locale: "es_MX",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
