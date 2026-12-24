import type { Metadata } from "next";
import Link from "next/link";
import PaginaLegal from "@/app/components/legal/PaginaLegal";
import { contacto } from "@/app/data/legal";

export const metadata: Metadata = {
  title: "Términos de servicio",
  description: "Las reglas para usar Deep: planes, pagos, cancelación, datos y responsabilidades.",
};

export default function TerminosPage() {
  return (
    <PaginaLegal
      titulo="Términos de servicio"
      intro="Son las reglas para usar Deep, el sistema para pedidos, caja, inventario, citas, clientes y marketing de negocios locales. Al crear una cuenta, el negocio las acepta."
    >
      <h2>El servicio</h2>
      <p>
        Deep es un servicio en línea que se usa desde el navegador del celular o de la computadora. Incluye los
        módulos del plan contratado, la puesta en marcha que se acuerde y soporte por WhatsApp de lunes a sábado,
        de 8 a. m. a 6 p. m.
      </p>

      <h2>Cuentas</h2>
      <ul>
        <li>La persona que crea la cuenta declara que puede representar al negocio.</li>
        <li>
          El dueño de la cuenta decide quién entra y con qué permisos, y responde por lo que hagan las personas
          que invita.
        </li>
        <li>Cada persona debe cuidar su acceso y avisar de inmediato si cree que alguien más lo usa.</li>
      </ul>

      <h2>Programa piloto</h2>
      <p>
        Los negocios aceptados en el programa piloto usan Deep sin costo durante 3 meses y sin obligación de
        contratar después. A cambio, comparten su opinión sobre el servicio. Deep solo mencionará el nombre del
        negocio como caso si este lo autoriza por escrito.
      </p>

      <h2>Planes y pagos</h2>
      <ul>
        <li>Los planes se pagan por mes adelantado y sus precios incluyen el IVA.</li>
        <li>El plan se renueva solo cada mes con el medio de pago registrado, y cada cobro tiene su comprobante electrónico.</li>
        <li>Un cambio de precio se avisa con al menos 30 días y aplica desde el siguiente mes.</li>
        <li>La puesta en marcha y los servicios a la medida se cobran aparte, según la cotización aceptada.</li>
      </ul>

      <h2>Pagos atrasados</h2>
      <p>
        Si un cobro falla, el negocio tiene 7 días para ponerse al día y conserva todas las funciones. Después,
        la cuenta pasa a solo lectura: se pueden ver y exportar los datos, pero no registrar nada nuevo, hasta que
        se pague. Ningún dato se borra por un atraso.
      </p>

      <h2>Cancelación</h2>
      <p>
        El negocio puede cancelar cuando quiera, sin multa. El plan sigue activo hasta el final del mes pagado y no
        hay reembolsos por días no usados. Después de cancelar, los datos se pueden exportar durante 30 días y
        luego se borran, salvo lo que la ley obligue a conservar.
      </p>

      <h2>Los datos del negocio</h2>
      <ul>
        <li>Los datos que el negocio registra son suyos y los puede exportar en cualquier momento.</li>
        <li>
          Con los datos de sus propios clientes, el negocio es el responsable y Deep los trata solo por encargo,
          para dar el servicio, como explica la <Link href="/privacidad">política de privacidad</Link>.
        </li>
        <li>Deep no vende esos datos ni los usa para nada distinto de dar y mejorar el servicio.</li>
      </ul>

      <h2>Lectura automática de facturas</h2>
      <p>
        Las facturas que se suben se leen con inteligencia artificial y la lectura puede tener errores. El
        negocio revisa los datos antes de guardarlos y responde por lo que confirma en su inventario y su caja.
      </p>

      <h2>Uso aceptable</h2>
      <p>No se permite usar Deep para:</p>
      <ul>
        <li>enviar mensajes a personas que no dieron su consentimiento para recibirlos;</li>
        <li>ofrecer productos o servicios ilegales, o publicar contenido engañoso u ofensivo;</li>
        <li>incumplir las políticas de WhatsApp y Meta, o las leyes de protección al consumidor;</li>
        <li>intentar entrar a datos de otros negocios o afectar el funcionamiento del servicio.</li>
      </ul>
      <p>Deep puede suspender una cuenta que incumpla estas reglas, avisando al negocio y explicando el motivo.</p>

      <h2>Disponibilidad</h2>
      <p>
        Deep busca estar disponible al menos el 99 % del tiempo cada mes, pero no puede garantizar un servicio sin
        interrupciones. Los mantenimientos programados se avisan con 24 horas.
      </p>

      <h2>Responsabilidad</h2>
      <p>
        Deep es una herramienta de apoyo: las decisiones del negocio basadas en sus reportes y consejos son del
        negocio. En lo que la ley permita, la responsabilidad de Deep se limita al monto pagado por el negocio en
        los últimos 3 meses. Nada de esto limita los derechos que da la Ley 7472 de Promoción de la Competencia y
        Defensa Efectiva del Consumidor cuando aplique.
      </p>

      <h2>Propiedad intelectual</h2>
      <p>
        El software, el diseño y la marca Deep pertenecen a Deep. El negocio conserva los derechos sobre su
        nombre, su marca, sus fotos y sus datos.
      </p>

      <h2>Cambios a estos términos</h2>
      <p>
        Los cambios se publican en esta página con su fecha y se avisan con 15 días de anticipación a quienes
        tengan una cuenta. Si el negocio no está de acuerdo, puede cancelar antes de que apliquen.
      </p>

      <h2>Ley aplicable y contacto</h2>
      <p>
        Estos términos se rigen por las leyes de la República de Costa Rica. Para cualquier consulta o reclamo,
        escribir a {contacto()}.
      </p>
    </PaginaLegal>
  );
}
