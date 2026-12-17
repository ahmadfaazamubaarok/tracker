import type { Metadata, Viewport } from "next";
import { ToastProvider } from "@/components/ToastProvider";
import { ConfirmProvider } from "@/components/ConfirmProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project Tracker",
  description:
    "Kanban board untuk melacak progres proyek pribadi: Pending, WIP, Selesai.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/assets/img/logo.svg", type: "image/svg+xml" },
      { url: "/assets/img/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/assets/img/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tracker",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("tracker_theme")||"system";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light");}catch(e){}})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300..700&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/cdn/lib/bootstrap/bootstrap.min.css" />
        <link
          rel="stylesheet"
          href="/cdn/lib/datatables/jquery.dataTables.min.css"
        />
        <link rel="stylesheet" href="/cdn/lib/toastr/toastr.min.css" />
        <link rel="stylesheet" href="/assets/css/app.css" />
      </head>
      <body className="page-default">
        <ToastProvider>
          <ConfirmProvider>{children}</ConfirmProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
