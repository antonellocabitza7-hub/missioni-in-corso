// Luoghi di Perdasdefogu già pronti: si scelgono con un tocco quando si crea una missione
// e compaiono sulla mappa come piccole insegne.
// Le coordinate vengono dai dati pubblici di OpenStreetMap (e dal sito pubblico del B&B).
// "primo: true" = si vede sempre; gli altri compaiono avvicinando la mappa.
// "alto: true" = insegna col palo più lungo, per non coprire quella del vicino.
export const LUOGHI_PERDAS = [
  { id: "market", nome: "Market Superasso (Crai)", corto: "Market", lat: 39.67707, lng: 9.43951, icona: "spesa", primo: true },
  { id: "posta", nome: "Ufficio Postale", corto: "Posta", lat: 39.67895, lng: 9.44157, icona: "posta", primo: true },
  { id: "comune", nome: "Comune", corto: "Comune", lat: 39.67803, lng: 9.44137, icona: "comune", primo: true },
  { id: "banca", nome: "Banco di Sardegna", corto: "Banca", lat: 39.67988, lng: 9.44079, icona: "banca", primo: true },
  { id: "bnb", nome: "B&B del Corso", corto: "B&B del Corso", lat: 39.68002, lng: 9.44078, icona: "letto", primo: true, alto: true },
  { id: "farmacia", nome: "Farmacia Mura", corto: "Farmacia", lat: 39.67906, lng: 9.44081, icona: "farmacia", primo: true },
  { id: "scuole", nome: "Scuole", corto: "Scuole", lat: 39.67864, lng: 9.44306, icona: "scuola", primo: true },
  { id: "chiesa", nome: "Chiesa di San Pietro", corto: "Chiesa", lat: 39.68213, lng: 9.44058, icona: "chiesa", primo: true },
  { id: "asilo", nome: "Scuola dell'Infanzia", corto: "Asilo", lat: 39.67786, lng: 9.4448, icona: "scuola" },
  { id: "carabinieri", nome: "Carabinieri", corto: "Carabinieri", lat: 39.67717, lng: 9.44082, icona: "scudo" },
  { id: "biblioteca", nome: "Biblioteca comunale", corto: "Biblioteca", lat: 39.6805, lng: 9.44108, icona: "libri" },
  { id: "piscina", nome: "Piscina comunale", corto: "Piscina", lat: 39.67782, lng: 9.44549, icona: "piscina" },
  { id: "q8", nome: "Distributore Q8", corto: "Benzina", lat: 39.67667, lng: 9.44014, icona: "benzina" },
  { id: "pasticceria", nome: "Pasticceria La Delizia", corto: "Pasticceria", lat: 39.67959, lng: 9.43965, icona: "dolce" },
  { id: "piazza", nome: "Piazza Europa", corto: "Piazza Europa", lat: 39.67847, lng: 9.44145, icona: "albero" },
  { id: "capriccio", nome: "Bar Il Capriccio", corto: "Il Capriccio", lat: 39.6792, lng: 9.44117, icona: "caffe" },
  { id: "oasi", nome: "Bar Oasi", corto: "Oasi", lat: 39.6791, lng: 9.4413, icona: "caffe", alto: true },
  { id: "campetto", nome: "Campetto di calcetto", corto: "Campetto", lat: 39.67679, lng: 9.43983, icona: "sport" },
  { id: "ristorante", nome: "Ristorante Mura", corto: "Ristorante", lat: 39.68198, lng: 9.44102, icona: "ristorante" },
];
