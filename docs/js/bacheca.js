// La bacheca: missioni già pronte che ognuno dei due può prendere quando vuole.
// Cosa fare, punti e premio sono decisi prima, qui. Chi la compie prende punti e premio dall'altro.
// Per cambiarle basta modificare questo elenco:
//   titolo (max 60 lettere), testo (cosa fare), tipo (uno dei tipi di missione), punti (1, 2 o 3), premio,
//   dolce: true per le parole tenere, luogo: codice di un luogo pronto (vedi luoghi-perdas.js), facoltativo.
export const BACHECA = [
  { id: "cucina", titolo: "Cucina splendente", testo: "Piatti, piano e lavello: tutto brilla", tipo: "cucina", punti: 1, premio: "Un caffè servito a tavola" },
  { id: "spazzatura", titolo: "Fuori i sacchi", testo: "Il sacco giusto nel giorno giusto, senza farselo ricordare", tipo: "casa", punti: 1, premio: "Il telecomando è tuo stasera" },
  { id: "letto", titolo: "Camera in ordine", testo: "Letto fatto, vestiti al loro posto, niente sedia-armadio", tipo: "casa", punti: 1, premio: "Dieci minuti di grattini" },
  { id: "bucato", titolo: "Bucato completo", testo: "Lavatrice, stesa e ritiro: dall'inizio alla fine", tipo: "casa", punti: 2, premio: "Scegli tu cosa si guarda stasera" },
  { id: "bagno", titolo: "Bagno da hotel", testo: "Pulito come quello degli ospiti", tipo: "casa", punti: 2, premio: "Colazione servita domani" },
  { id: "pavimenti", titolo: "Pavimenti lucidi", testo: "Scopa e straccio in tutta la casa", tipo: "casa", punti: 2, premio: "Stasera i piatti non sono affar tuo" },
  { id: "spesa", titolo: "Spesa grossa", testo: "Lista completa, niente dimenticanze", tipo: "spesa", punti: 2, premio: "Un capriccio nel carrello, offro io", luogo: "market" },
  { id: "chef", titolo: "Chef per una sera", testo: "Cena cucinata e cucina pulita alla fine", tipo: "cucina", punti: 3, premio: "Il dolce lo scegli tu" },
  { id: "auto", titolo: "Auto come nuova", testo: "Lavata dentro e fuori, tappetini compresi", tipo: "auto", punti: 3, premio: "La prossima gita la decidi tu" },
  { id: "nanna", titolo: "Nanna, ci penso io", testo: "Bagnetto, pigiama e storia della buonanotte al piccolo", tipo: "casa", punti: 2, premio: "Un'ora tutta per te, quando vuoi", dolce: true },
  { id: "colazione", titolo: "Colazione a sorpresa", testo: "Pronta in tavola prima che l'altro si alzi", tipo: "cucina", punti: 2, premio: "Un bacio di ringraziamento", dolce: true },
  { id: "pensiero", titolo: "Un pensiero senza motivo", testo: "Un piccolo regalo o un biglietto, così, senza ricorrenze", tipo: "regalo", punti: 2, premio: "Un abbraccio lungo", dolce: true },
  { id: "serata", titolo: "Serata organizzata", testo: "Pensa tu a tutto: dove, quando e cosa", tipo: "sorpresa", punti: 3, premio: "La prossima la organizzo io", dolce: true },
  { id: "allenamento", titolo: "Mezz'ora di movimento", testo: "Trenta minuti veri, niente scuse", tipo: "sport", punti: 1, premio: "Doccia lunga senza fretta" },
];
