import { About } from "@/components/about";
import { Contact, Footer } from "@/components/contact";
import { Hero } from "@/components/hero";
import { Nav } from "@/components/nav";
import { Timeline } from "@/components/timeline";
import { Leadership, Policy, Ventures } from "@/components/work-sections";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <About />
        <Ventures />
        <Policy />
        <Leadership />
        <Timeline />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
