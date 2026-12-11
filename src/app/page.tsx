import Nav from "./components/landing/Nav";
import Hero from "./components/landing/Hero";
import Problems from "./components/landing/Problems";
import Modules from "./components/landing/Modules";
import Automations from "./components/landing/Automations";
import Section from "./components/landing/Section";
import Industries from "./components/landing/Industries";
import HowItWorks from "./components/landing/HowItWorks";
import Demos from "./components/landing/Demos";
import Pricing from "./components/landing/Pricing";
import About from "./components/landing/About";
import Faq from "./components/landing/Faq";
import Contact from "./components/landing/Contact";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main>
        <Hero />
        <Problems />
        <Modules />
        <Section
          id="automatizaciones"
          eyebrow="Automatizaciones"
          title={
            <>
              Tareas que pasan <em>solas</em>
            </>
          }
          intro="Lo que hoy haces a mano, Deep lo hace por ti. Elige un ejemplo para ver cómo funciona."
        >
          <Automations />
        </Section>
        <Industries />
        <HowItWorks />
        <Demos />
        <Pricing />
        <About />
        <Faq />
        <Contact />
      </main>
    </div>
  );
}
