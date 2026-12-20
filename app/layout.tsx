import "@xyflow/react/dist/style.css";
import "./globals.css";
export const metadata = {
  title: "RepoAtlas · Code explorer",
  description: "Explore repository dependencies and calls.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
