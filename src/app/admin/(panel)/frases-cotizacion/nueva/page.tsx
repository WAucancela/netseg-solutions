import { guardarFrase } from "../actions";
import { FraseForm } from "../frase-form";

export default function NuevaFrasePage() {
  return (
    <div>
      <div className="admin-page-head">
        <h1>Nueva frase</h1>
      </div>
      <FraseForm action={guardarFrase.bind(null, null)} />
    </div>
  );
}
