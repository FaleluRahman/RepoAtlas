import "@xyflow/react/dist/style.css";
import "./globals.css";
export const metadata = {
  title: "RepoAtlas · Code explorer",
  description: "Map imports and calls across seven languages, compare commits and export an SVG from your browser.",
  icons: {
    icon: "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#6544db"/><path d="M8 9L16 22L24 9" fill="none" stroke="white" stroke-width="2"/><g fill="white"><circle cx="8" cy="9" r="3"/><circle cx="16" cy="22" r="3"/><circle cx="24" cy="9" r="3"/></g></svg>'),
  },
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
