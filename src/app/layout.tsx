import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OzChat",
  description: "הקהילה של בית הספר: רעיונות, חוגים ושאלות אנונימיות למורים",
};

// Applies the saved theme before the page paints, so there is no flash of the wrong colors.
// The list must match THEMES in src/components/ozchat/ThemeSwitcher.tsx.
const themeScript = `try{var t=localStorage.getItem("ozchat-theme");if(["classic","dark","ocean","forest","sunset"].indexOf(t)<0)t="classic";document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="classic"}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // the theme attribute is set by the script before React loads
    <html lang="he" dir="rtl" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
