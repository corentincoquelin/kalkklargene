export const metadata = {
  title: "KALK/KLAR — Générateur photo → affiche",
  description: "Transformer une photo en affiche instantanément (KLAR & KALK presets)",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: "Futura, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
