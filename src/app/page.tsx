import Image from "next/image";
import {
  Palette,
  Globe,
  Code2,
  Megaphone,
  Camera,
  PartyPopper,
  GraduationCap,
  Brush,
  Gamepad2,
  Box,
  Bug,
} from "lucide-react";
import Header from "./components/Header";
import Banner from "./components/Banner";
import CodeComponent from "./components/CodeComponent";
import Portafolio from "./components/Portafolio";

const services = [
  { icon: Palette, title: "Diseño gráfico", text: "Flyers, menús, publicaciones y todo lo que tu negocio necesita para verse profesional." },
  { icon: Globe, title: "Diseño web", text: "Sitios claros, rápidos y hechos a la medida, para que tus clientes te encuentren." },
  { icon: Code2, title: "Desarrollo de software", text: "¿Tienes una idea o un proceso que automatizar? Lo convertimos en una aplicación." },
  { icon: Megaphone, title: "Marketing digital", text: "Contenido y estrategia para que tu negocio se mueva en redes." },
];

const extras = [
  { icon: Camera, text: "Fotografía de producto y de eventos. Próximamente, Deep F." },
  { icon: PartyPopper, text: "Eventos especiales, con todo organizado para que solo disfrutes." },
  { icon: GraduationCap, text: "Charlas y talleres para aprender el mundo digital sin tecnicismos." },
  { icon: Brush, text: "Arte, pintura y dibujo para guardar tus recuerdos de forma única." },
  { icon: Gamepad2, text: "Gamers y streamers: interfaces diseñadas y apoyo con moderación." },
  { icon: Box, text: "Figuras y diseño 3D para ideas que necesitan forma." },
];

const purpose = [
  "Que cada emprendedor y pequeño negocio tenga un lugar digno en el mundo digital.",
  "Compartir lo que sabemos y enseñar a otros sobre tecnología, sin barreras.",
  "Seguir curiosos: explorar el mundo y las cosas increíbles que esconde.",
  "Crecer ayudando a las personas a lograr lo que se proponen.",
];

const steps = [
  { title: "Escuchamos", text: "Entendemos cómo funciona tu negocio y qué te quita tiempo antes de proponer nada." },
  { title: "Proponemos", text: "Te decimos qué hacer primero, cuánto cuesta y cuánto tarda, sin letra pequeña." },
  { title: "Construimos", text: "Entregamos por etapas para que veas avances reales y puedas opinar en el camino." },
  { title: "Acompañamos", text: "Te enseñamos a usarlo y seguimos disponibles cuando tu negocio crezca." },
];

export default function WelcomePage() {
  return (
    <div className="min-h-screen text-[var(--paper)] font-body">
      <Header />
      <Banner />

      <main className="mx-auto max-w-6xl px-6 py-12 space-y-20">
        {/* Intro */}
        <section className="text-center max-w-3xl mx-auto">
          <h2 className="font-display font-light text-[clamp(36px,5vw,56px)] leading-none tracking-[-0.02em] mb-6">
            Bienvenidos a <em className="font-normal">Deep</em>
          </h2>
          <p className="text-[var(--paper-dim)] text-lg leading-relaxed">
            Somos un estudio pequeño que ayuda a emprendedores y negocios locales a dar el salto
            al mundo digital: diseño, desarrollo y estrategia, con trato cercano y sin
            complicaciones.
          </p>
        </section>

        {/* Código + imagen */}
        <section className="grid md:grid-cols-2 gap-8 items-start">
          <CodeComponent />
          <div className="relative h-[420px] rounded-[3px] overflow-hidden border border-[var(--line)]">
            <Image
              src="/mainImages/Arte.jpeg"
              alt="Tubos de pintura al óleo sobre un cuaderno de dibujo"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </section>

        {/* Propósito */}
        <section>
          <h2 className="section-title">Nuestro propósito</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {purpose.map((p, i) => (
              <div key={p} className="card p-6 flex gap-4">
                <span className="font-mono text-[var(--accent-text)]">0{i + 1}</span>
                <p className="text-[var(--paper)]">{p}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Servicios */}
        <section>
          <h2 className="section-title">¿Qué hacemos?</h2>
          <p className="text-[var(--paper-dim)] mb-6 max-w-2xl">
            Nacimos para ayudar a quien lo necesite. Estos son los servicios con los que
            podemos acompañarte:
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--line)] border border-[var(--line)]">
            {services.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="bg-[var(--ink)] p-7 transition-colors duration-200 hover:bg-[var(--ink-soft)]"
              >
                <Icon className="h-6 w-6 text-[var(--accent-text)] mb-5" />
                <h3 className="font-display text-[24px] leading-tight mb-2">{title}</h3>
                <p className="text-sm text-[var(--paper-dim)]">{text}</p>
              </div>
            ))}
          </div>

          {/* DeepBug */}
          <div className="card mt-6 p-7 md:p-10 grid md:grid-cols-[auto_1fr] gap-8 items-center">
            <div className="font-display font-semibold text-[34px] leading-[0.82] tracking-[-0.02em]">
              <span className="block">Deep</span>
              <em className="block">Bug</em>
            </div>
            <div>
              <p className="eyebrow mb-3 flex items-center gap-2">
                <Bug className="h-4 w-4" /> Revista tech de Deep
              </p>
              <p className="text-[var(--paper-dim)] max-w-3xl">
                Nuestra revista de tecnología en español: noticias y análisis de inteligencia
                artificial, gaming y ciberseguridad, redactados y revisados a diario. También en
                inglés y portugués.
              </p>
            </div>
          </div>
        </section>

        {/* Extras */}
        <section>
          <h2 className="section-title">También podemos ayudarte con</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {extras.map(({ icon: Icon, text }) => (
              <li key={text} className="card p-5 flex gap-4 items-start">
                <Icon className="h-5 w-5 shrink-0 mt-0.5 text-[var(--accent-text)]" />
                <span className="text-sm text-[var(--paper)]">{text}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Proceso */}
        <section>
          <h2 className="section-title">Cómo trabajamos</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((step, i) => (
              <li key={step.title} className="card p-6">
                <span className="font-mono text-[var(--accent-text)]">0{i + 1}</span>
                <h3 className="font-display text-[24px] leading-tight mt-2 mb-2">{step.title}</h3>
                <p className="text-sm text-[var(--paper-dim)]">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Equipo */}
        <section>
          <h2 className="section-title">Nuestro equipo</h2>
          <p className="text-[var(--paper-dim)] mb-8">
            Somos un equipo pequeño y vamos creciendo poco a poco. ¿Te gustaría sumarte o trabajar
            con nosotros?
          </p>
          <div className="card grid md:grid-cols-2 overflow-hidden max-w-3xl">
            <div className="relative h-72 md:h-full min-h-[18rem]">
              <Image
                src="/mainImages/CharlaCTPE.webp"
                alt="Christopher Monge"
                fill
                className="object-cover"
              />
            </div>
            <div className="p-6 flex flex-col justify-center">
              <h3 className="font-display text-[28px] leading-tight">Christopher Monge</h3>
              <p className="eyebrow mt-1 mb-4">Desarrollador y contador</p>
              <p className="text-[var(--paper-dim)]">
                Desarrollo full stack con formación contable: leo un negocio como leo un código. Me gusta entender bien el problema de cada cliente y buscarle
                una solución que funcione de verdad.
              </p>
            </div>
          </div>
        </section>

        <Portafolio />
      </main>
    </div>
  );
}
