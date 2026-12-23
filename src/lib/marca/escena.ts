// Escena 3D de la rueda. Se importa de forma diferida (three.js pesa): mientras
// carga, o si no hay WebGL, se ve la rueda en SVG.
import * as T from 'three';
import { rueda, C } from './rueda';


function ambiente(renderer: T.WebGLRenderer) {
  const s = new T.Scene();
  s.background = new T.Color('#cfeaf2');
  const luz = (color: string, k: number, x: number, y: number, z: number, w: number, h: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  luz('#ffffff', 3.2, -3, 5, 4, 6, 3);
  luz('#ffffff', 1.6, 5, 1, 3, 1.4, 6);
  luz(C.celeste, 1.4, -5, -2, 2, 2, 5);
  luz('#06222b', 1, 0, -6, 0, 12, 12);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, 0.03).texture;
  g.dispose();
  s.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
  return t;
}

type AlCuadro = (t: number, dt: number, quieto: boolean) => void;

export class Escenario {
  readonly s = new T.Scene();
  readonly cam: T.PerspectiveCamera;
  readonly raton = { x: 0, y: 0, sx: 0, sy: 0 };
  alCuadro?: AlCuadro;
  private r: T.WebGLRenderer;
  private quieto = matchMedia('(prefers-reduced-motion: reduce)');
  private fin = new AbortController();
  private tam: ResizeObserver;
  private vista: IntersectionObserver;
  private visible = false;
  private t = 0;
  private antes = 0;
  private raf = 0;

  constructor(private caja: HTMLElement, z: number) {
    this.r = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.r.toneMapping = T.NeutralToneMapping;
    this.r.domElement.setAttribute('aria-hidden', 'true');
    this.s.environment = ambiente(this.r);
    this.cam = new T.PerspectiveCamera(32, 1, 0.1, 40);
    this.cam.position.z = z;
    const sol = new T.DirectionalLight('#fff', 1.5);
    sol.position.set(-2, 3, 4);
    this.s.add(sol);
    caja.append(this.r.domElement);
    this.tam = new ResizeObserver(() => this.medir());
    this.tam.observe(caja);
    // Solo se dibuja mientras está en pantalla, para cuidar la batería.
    this.vista = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.pedir(); }, { rootMargin: '80px' });
    this.vista.observe(caja);
    const op = { passive: true, signal: this.fin.signal };
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this.raton.x = e.clientX / innerWidth - 0.5;
      this.raton.y = e.clientY / innerHeight - 0.5;
    }, op);
    // Con menos movimiento no hay animación continua: se redibuja al bajar.
    addEventListener('scroll', () => { if (this.quieto.matches) this.pedir(); }, op);
    this.medir();
  }

  destruir() {
    this.fin.abort();
    this.tam.disconnect();
    this.vista.disconnect();
    cancelAnimationFrame(this.raf);
    this.visible = false;
    this.s.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
    this.s.environment?.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
    this.r.domElement.remove();
    this.caja.classList.remove('lista');
  }
  private medir() {
    const { clientWidth: w, clientHeight: h } = this.caja;
    if (!w || !h) return;
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.pedir();
  }
  private pedir() { if (this.visible && !this.raf) { this.antes = performance.now(); this.raf = requestAnimationFrame((a) => this.cuadro(a)); } }
  private cuadro(ahora: number) {
    this.raf = 0;
    if (!this.visible) return;
    const dt = Math.min((ahora - this.antes) / 1000, 0.05), q = this.quieto.matches;
    if (!q) this.t += dt;
    const k = 1 - Math.exp(-dt * 5);
    this.raton.sx += ((q ? 0 : this.raton.x) - this.raton.sx) * k;
    this.raton.sy += ((q ? 0 : this.raton.y) - this.raton.sy) * k;
    this.alCuadro?.(this.t, dt, q);
    this.r.render(this.s, this.cam);
    this.caja.classList.add('lista');
    if (!q) { this.antes = ahora; this.raf = requestAnimationFrame((a) => this.cuadro(a)); }
  }
}

const GRUESO = 0.075;
export function rueda3D(nombre: string) {
  const grupo = new T.Group();
  const mats: Record<string, T.MeshPhysicalMaterial> = {};
  const mat = (c: string) => (mats[c] ??= new T.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: 0.75 }));
  rueda(nombre).forEach((capa, i) => {
    const g = new T.Group();
    g.userData.base = i * GRUESO * 0.92; // posición con la rueda cerrada
    for (const f of capa) {
      const forma = new T.Shape(f.pts.map(([x, y]) => new T.Vector2(x, y)));
      const alto = f.lift ? 0.022 : GRUESO;
      const geo = new T.ExtrudeGeometry(forma, { depth: alto, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 1 });
      const malla = new T.InstancedMesh(geo, mat(f.color), f.rep);
      const m = new T.Matrix4();
      for (let j = 0; j < f.rep; j++) malla.setMatrixAt(j, m.makeRotationZ(((j + f.giro) / f.rep) * Math.PI * 2));
      malla.position.z = f.lift ? GRUESO + (f.lift - 1) * 0.02 : 0;
      malla.frustumCulled = false;
      g.add(malla);
    }
    g.position.z = g.userData.base;
    grupo.add(g);
  });
  return grupo;
}
