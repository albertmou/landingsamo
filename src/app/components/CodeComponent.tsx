const CodeComponent = () => {
  return (
    <div className="rounded-[3px] border border-[var(--line)] bg-[var(--ink-soft)] overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--line)]">
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--line)]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--line)]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--bug)]" />
        <span className="ml-3 font-mono text-xs text-[var(--paper-dim)]">saludos.tsx</span>
      </div>
      <pre className="p-6 font-mono text-[13px] leading-relaxed overflow-x-auto text-[var(--paper-dim)]">
        <code>
          <span className="text-[var(--accent-text)]">const</span>{" "}
          <span className="text-[var(--paper)]">Saludos</span> = () =&gt; {"{"}
          {"\n"}  <span className="text-[var(--accent-text)]">return</span> (
          {"\n"}    {"<>"}
          {"\n"}      {"<h2>"}Saludos a todos, {"</h2>"}
          {"\n"}      {"<p>"}
          {"\n"}        Aquí encontrarás lo que nos define
          {"\n"}        y aquello en lo que
          {"\n"}        trabajaremos mientras nos regales
          {"\n"}        tu confianza.
          {"\n"}
          {"\n"}        ¿Por qué hablamos de Deep como si fuera alguien?
          {"\n"}
          {"\n"}        Porque queremos que sea más que un
          {"\n"}        nombre: una referencia de trabajo bien hecho.
          {"\n"}
          {"\n"}        Nuestro lema:
          {"\n"}      {"</p>"}
          {"\n"}      {"<span>"}
          {"\n"}        <span className="text-[var(--accent-text)]">Noblesse Oblige</span>
          {"\n"}      {"</span>"}
          {"\n"}      Usa tus fortalezas, para ayudar a otros.
          {"\n"}    {"</>"}
          {"\n"}  )
          {"\n"}{"}"}
        </code>
      </pre>
    </div>
  );
};
export default CodeComponent;
