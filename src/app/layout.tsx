import type { Metadata } from "next";
import { Noto_Sans, Bricolage_Grotesque } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MainSidebar } from "@/components/main-sidebar";
import { TopNavTitle } from "@/components/top-nav-title";
import { Toaster } from "@/components/ui/toast";

const notoSans = Noto_Sans({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-noto-sans",
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
});

export const metadata: Metadata = {
  title: "Learny - LMS Platform",
  description: "Modern Learning Management System Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolageGrotesque.variable} font-sans h-full antialiased`}
    >
      <body className="min-h-full w-full flex flex-col font-sans bg-background text-foreground">
        <Script src="https://cdn.lordicon.com/lordicon.js" strategy="afterInteractive" />
        <TooltipProvider>
          <Toaster>
            <SidebarProvider className="w-full">
              <MainSidebar />
              <SidebarInset className="flex flex-col min-h-screen min-w-0 flex-1">
                <header className="sticky top-0 flex h-14 shrink-0 items-center gap-4 px-4 bg-[#ffffff]/90 backdrop-blur-md border-b border-black/5 z-30">
                  <div className="flex items-center gap-2">
                    <SidebarTrigger className="-ml-1" />
                    <div className="h-4 w-px bg-black/5" />
                    <TopNavTitle />
                  </div>
                </header>
                <main className="flex-1 min-w-0 w-full p-6">{children}</main>
              </SidebarInset>
            </SidebarProvider>
          </Toaster>
        </TooltipProvider>
      </body>
    </html>
  );
}
