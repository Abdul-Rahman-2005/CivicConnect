import { Geist, Geist_Mono } from "next/font/google";
import "@/styles/globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { SocketProvider } from "@/context/SocketContext";
import { SidebarProvider } from "@/context/SidebarContext";
import ToastManager from "@/components/ToastManager";
import ErrorBoundary from "@/components/ErrorBoundary";
import PWARegister from "@/components/PWARegister";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "CivicConnect",
  description: "Civic Issue Reporting and Resolution System",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon-maskable.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <PWARegister />
        <AuthProvider>
          <SocketProvider>
            <SidebarProvider>
              <ToastManager />
              <ErrorBoundary fallbackMessage="CivicConnect encountered an error. Please refresh the page.">
                {children}
              </ErrorBoundary>
            </SidebarProvider>
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}