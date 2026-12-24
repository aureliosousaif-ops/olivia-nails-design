import { Header, StickyCTA } from "@/components/site/chrome";
import { Footer } from "@/components/site/footer";
import { getPolicies } from "@/lib/server-api";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const p = await getPolicies();
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-plum focus:px-4 focus:py-2 focus:text-pearl">
        Pular para o conteúdo
      </a>
      <Header contact={{ address: p.address, instagram: p.instagram, instagramHandle: p.instagramHandle }} />
      <main id="conteudo">{children}</main>
      <Footer />
      <StickyCTA />
    </>
  );
}
