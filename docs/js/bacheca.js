// La bacheca: missioni già pronte che ognuno dei due può prendere quando vuole.
// Cosa fare, punti e premio sono decisi prima, qui. Chi la compie prende punti e premio dall'altro.
// Elenco deciso insieme il 09/12/2026. Per cambiarle basta modificare questo elenco:
//   titolo (max 60 lettere), testo (cosa fare), tipo (uno dei tipi di missione), punti (1, 2 o 3), premio,
//   dolce: true per le parole tenere, luogo: codice di un luogo pronto (vedi luoghi-perdas.js), facoltativo.
export const BACHECA = [
  { id: "letto", titolo: "Camera in ordine", testo: "Letto fatto, vestiti al loro posto, niente sedia-armadio", tipo: "casa", punti: 1, premio: "Dieci minuti di grattini" },
  { id: "spazzatura", titolo: "Fuori i sacchi", testo: "Il sacco giusto nel giorno giusto, senza farselo ricordare", tipo: "casa", punti: 2, premio: "Il telecomando è tuo stasera" },
  { id: "pellet", titolo: "Pellet al terzo piano", testo: "Sacchi su per le scale e stufa carica", tipo: "casa", punti: 2, premio: "Massaggio alle spalle, meritato" },
  { id: "spesa", titolo: "Spesa grossa", testo: "Lista completa, niente dimenticanze", tipo: "spesa", punti: 2, premio: "Un capriccio nel carrello, offro io", luogo: "market" },
  { id: "bolletta", titolo: "Pagare bolletta", testo: "Pagare una bolletta alla posta o in banca (no online)", tipo: "soldi", punti: 3, premio: "Un bel bacio" },
  { id: "bnb", titolo: "B&B pronto per gli ospiti", testo: "Lenzuola, bagno e cucina a posto prima dell'arrivo", tipo: "casa", punti: 1, premio: "Cena fuori, offro io", luogo: "bnb" },
  { id: "chef", titolo: "Chef per una sera", testo: "Cena cucinata e cucina pulita alla fine", tipo: "cucina", punti: 1, premio: "Il dolce lo scegli tu" },
  { id: "auto", titolo: "Auto come nuova", testo: "Lavata dentro e fuori, tappetini compresi", tipo: "auto", punti: 3, premio: "La prossima gita la decidi tu" },
  { id: "colazione", titolo: "Colazione a sorpresa", testo: "Pronta in tavola prima che l'altro si alzi", tipo: "cucina", punti: 2, premio: "Un bacio di ringraziamento", dolce: true },
  { id: "pensiero", titolo: "Un pensiero senza motivo", testo: "Un piccolo regalo o un biglietto, così, senza ricorrenze", tipo: "regalo", punti: 3, premio: "Un abbraccio lungo", dolce: true },
  { id: "serata", titolo: "Serata organizzata", testo: "Pensa tu a tutto: dove, quando e cosa", tipo: "sorpresa", punti: 3, premio: "La prossima la organizzo io", dolce: true },
  { id: "allenamento", titolo: "Mezz'ora di movimento", testo: "Trenta minuti veri, niente scuse", tipo: "sport", punti: 2, premio: "Doccia lunga senza fretta" },
];
