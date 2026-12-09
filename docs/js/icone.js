// Icone dell'app: restituisce il disegno SVG pronto da mettere nella pagina.
import { DISEGNI } from "./icone-dati.js";

export function icona(nome, classe = "") {
  const dentro = DISEGNI[nome] || DISEGNI.stella;
  return (
    '<svg class="ic ' + classe + '" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">' +
    dentro +
    "</svg>"
  );
}

export function haIcona(nome) {
  return Object.prototype.hasOwnProperty.call(DISEGNI, nome);
}
