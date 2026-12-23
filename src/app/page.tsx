import Parallax from "./components/marca/Parallax";
import Nav from "./components/landing/Nav";
import Hero from "./components/landing/Hero";
import Problems from "./components/landing/Problems";
import Modules from "./components/landing/Modules";
import Automations from "./components/landing/Automations";
import TuRueda from "./components/landing/TuRueda";
import Demos from "./components/landing/Demos";
import HowItWorks from "./components/landing/HowItWorks";
import Industries from "./components/landing/Industries";
import Pricing from "./components/landing/Pricing";
import About from "./components/landing/About";
import Contact from "./components/landing/Contact";

export default function HomePage() {
  return (
    <div className="landing">
      <Parallax />
      <Nav />
      <main>
        <Hero />
        <Problems />
        <Modules />
        <Automations />
        <TuRueda />
        <Demos />
        <HowItWorks />
        <Industries />
        <Pricing />
        <About />
        <Contact />
      </main>
    </div>
  );
}
