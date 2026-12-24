import type { Metadata } from "next";
import Link from "next/link";
import PaginaLegal from "@/app/components/legal/PaginaLegal";
import { contacto, responsable } from "@/app/data/legal";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Qué datos recoge Deep, para qué los usa, con quién los comparte y cómo ejercer tus derechos.",
};

export default function PrivacidadPage() {
  const quien = responsable.nombreLegal
    ? `${responsable.nombreLegal}${responsable.cedula ? `, cédula ${responsable.cedula}` : ""}`
    : "la persona titular de Deep";
  return (
    <PaginaLegal
      titulo="Política de privacidad"
      intro="Explica qué datos personales recoge Deep, para qué los usa, con quién los comparte y cómo puede cada persona consultarlos, corregirlos o pedir que se borren."
    >
      <h2>Quién es responsable</h2>
      <p>
        El responsable de los datos es {quien}, con domicilio en {responsable.domicilio} (en adelante, “Deep”).
        Esta política sigue la Ley 8968 de Protección de la Persona frente al Tratamiento de sus Datos
        Personales y su reglamento.
      </p>

      <h2>Qué datos recogemos</h2>
      <ul>
        <li>
          <strong>Formulario de contacto:</strong> nombre, nombre y tipo de negocio, número de WhatsApp, correo
          (opcional) y el mensaje que se escriba.
        </li>
        <li>
          <strong>Cuentas de Deep (cuando el servicio esté disponible):</strong> datos de la persona que crea la
          cuenta, datos del negocio y la información que el negocio registre: ventas, gastos, inventario,
          facturas de proveedores, pedidos, citas y clientes.
        </li>
        <li>
          <strong>Demos del sitio:</strong> lo que se escribe en las demos se guarda solo en el navegador de quien
          las usa y Deep no lo recibe. La excepción es la foto o el PDF de una factura en la demo de inventario,
          que se envía para leerla automáticamente, como se explica abajo.
        </li>
        <li>
          <strong>Datos técnicos mínimos:</strong> los registros que generan los servidores al visitar el sitio,
          como la dirección IP y el tipo de navegador, para seguridad y para resolver fallas.
        </li>
      </ul>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Responder a quien pide información y coordinar un diagnóstico o el programa piloto.</li>
        <li>Dar el servicio contratado, cobrarlo, emitir los comprobantes y dar soporte.</li>
        <li>Mejorar Deep a partir de cómo se usa, con datos agrupados que no identifican a nadie.</li>
        <li>Cumplir obligaciones legales y tributarias.</li>
      </ul>
      <p>Deep no vende datos personales ni los usa para publicidad de terceros.</p>

      <h2>Consentimiento</h2>
      <p>
        Al enviar el formulario o crear una cuenta, la persona da su consentimiento expreso para este uso,
        marcando la casilla correspondiente. Puede retirarlo en cualquier momento escribiendo a {contacto()}.
      </p>

      <h2>Con quién los compartimos</h2>
      <p>
        Deep usa proveedores que tratan datos por su cuenta y bajo sus instrucciones. Varios están fuera de Costa
        Rica, por lo que los datos pueden almacenarse o procesarse en otros países, principalmente en Estados
        Unidos. Al dar su consentimiento, la persona acepta esa transferencia.
      </p>
      <ul>
        <li><strong>Vercel:</strong> aloja el sitio y la aplicación.</li>
        <li><strong>Formspree:</strong> recibe los mensajes del formulario de contacto.</li>
        <li>
          <strong>Anthropic (Claude):</strong> lee las facturas que se suben para transcribirlas. Recibe solo el
          archivo de la factura, no lo usa para entrenar modelos y Deep no lo guarda en sus servidores.
        </li>
        <li>
          <strong>Cuando el servicio esté disponible:</strong> Supabase (base de datos y archivos), Meta
          (mensajes de WhatsApp), una pasarela de pago, un servicio de correo y un proveedor de facturación
          electrónica. Esta lista se actualizará con sus nombres antes de empezar a cobrar.
        </li>
      </ul>

      <h2>Datos de los clientes de cada negocio</h2>
      <p>
        Cuando un negocio guarda en Deep datos de sus propios clientes (por ejemplo, teléfonos, visitas o citas),
        el negocio es el responsable de esos datos y Deep solo los trata por encargo, para dar el servicio. El
        negocio debe contar con el consentimiento de sus clientes, en especial para escribirles por WhatsApp.
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <ul>
        <li>Mensajes del formulario: hasta 12 meses después del último contacto, si no se contrata el servicio.</li>
        <li>
          Cuentas: mientras estén activas. Al cancelar, los datos se pueden exportar durante 30 días y después se
          borran, salvo lo que la ley obligue a conservar, como los comprobantes de pago.
        </li>
      </ul>

      <h2>Derechos de cada persona</h2>
      <p>
        Toda persona puede pedir acceso a sus datos, su rectificación o su supresión, y retirar su
        consentimiento, escribiendo a {contacto()}. Deep responde dentro del plazo que establece la ley. Si la
        respuesta no es satisfactoria, se puede acudir a la Agencia de Protección de Datos de los Habitantes
        (PRODHAB).
      </p>

      <h2>Seguridad</h2>
      <p>
        Los datos viajan cifrados y se guardan con controles de acceso, de forma que cada negocio solo ve su
        propia información. Si ocurre un incidente que afecte datos personales, Deep avisará a las personas
        afectadas y actuará según la ley.
      </p>

      <h2>Cambios a esta política</h2>
      <p>
        Los cambios se publican en esta página con su fecha. Si son importantes, Deep los avisa por correo o
        WhatsApp a quienes tengan una cuenta. Ver también los <Link href="/terminos">términos de servicio</Link>.
      </p>
    </PaginaLegal>
  );
}
