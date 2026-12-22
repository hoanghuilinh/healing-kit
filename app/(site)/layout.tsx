import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wall flex min-h-svh flex-col overflow-x-clip">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}
