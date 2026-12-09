// Parte prima di tutto il resto: sceglie subito tema chiaro o scuro, così la pagina non lampeggia.
(function () {
  var scelta = "auto";
  try {
    var dati = JSON.parse(localStorage.getItem("missioni-in-corso:v1") || "null");
    if (dati && (dati.tema === "chiaro" || dati.tema === "scuro")) scelta = dati.tema;
  } catch (e) { /* memoria non leggibile: tema automatico */ }
  if (scelta === "auto") scelta = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "scuro" : "chiaro";
  document.documentElement.dataset.tema = scelta;
})();
