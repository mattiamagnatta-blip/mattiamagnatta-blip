import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/big-shoulders-display';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import '@fontsource-variable/hanken-grotesk';
import '@fontsource-variable/karla';
import '@fontsource/young-serif';
import './globals.css';

// Every font is listed here, but a browser downloads only the ones the page uses.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
