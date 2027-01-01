import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ApolloWrapper } from "@/lib/graphql/ApolloWrapper";
import { Shell } from "@/components/layout/Shell";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialogContainer } from "@/components/ui/ConfirmDialogContainer";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CRM",
  description: "Schema-driven CRM data workspace",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <ApolloWrapper>
          <Shell>{children}</Shell>
          <ToastContainer />
          <ConfirmDialogContainer />
        </ApolloWrapper>
      </body>
    </html>
  );
}
