import { guardarActividad } from "../actions";
import { ActividadForm } from "../actividad-form";

export default function NuevaActividadPage() {
  return (
    <div>
      <div className="admin-page-head">
        <h1>Nueva actividad</h1>
      </div>
      <ActividadForm action={guardarActividad.bind(null, null)} />
    </div>
  );
}
