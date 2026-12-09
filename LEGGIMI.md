# Missioni in Corso

Le missioni di tutti i giorni, sulla mappa. Per due: Antonello e Giorgia.

Uno assegna una missione vera (la spesa, il pacco da ritirare, una sorpresa), l'altro la riceve su WhatsApp, la vede sulla mappa e la compie. Chi compie fa punti, e a fine mese si vede la classifica.

## In breve

- **Indirizzo dell'app:** https://antonellocabitza7-hub.github.io/missioni-in-corso/
- **Non serve nessun account.** Niente registrazione, niente password. Giorgia apre un link e funziona.
- **Le missioni stanno sul telefono**, non su un server. Viaggiano dentro i link che mandate voi.
- **Costo:** zero. L'app è ospitata gratis su GitHub Pages.

## Come si usa

1. **Prima volta.** Apri l'indirizzo dell'app, scrivi i due nomi, tocca chi sei tu su quel telefono, poi "Si parte". Chi riceve il primo link non deve fare nemmeno questo: l'app capisce tutto dal link.
2. **Nuova missione.** Tasto **+** in basso. Dai un nome, scegli il tipo, il luogo (un luogo pronto, una ricerca, oppure un tocco sulla mappa), quanto vale e cosa c'è in palio. Poi "Condividi".
3. **Mandarla.** "Manda su WhatsApp" apre WhatsApp con il messaggio già scritto. "Con cartolina" apre la condivisione del telefono e allega anche l'immagine della missione.
4. **Riceverla.** Chi riceve tocca il link: compare "Nuova missione", il segnaposto cade sulla mappa e la missione entra in "Da fare". "Quanto dista?" mostra la distanza, "Portami lì" apre Google Maps.
5. **Missione compiuta.** Timbro, coriandoli e punti. Poi "Dillo su WhatsApp": il link di ritorno segna la missione come compiuta anche sull'altro telefono.

### Il premio, in tre modi

- **Premio:** lo scrive chi assegna.
- **Busta chiusa:** lo scrive chi assegna, ma chi riceve lo scopre solo a missione compiuta.
- **A scelta:** chi assegna propone 2 o 3 premi, chi compie sceglie. Vale solo per le missioni toste da 3 punti.

### La bacheca: missioni già pronte

In "Missioni" c'è la **Bacheca**: un elenco di missioni già decise, con cosa fare, punti e premio stabiliti prima. Nessuno le assegna: chi vuole ne prende una con "La faccio io". Quando la compie prende i punti, e il premio glielo deve l'altro. L'altro lo viene a sapere dal solito link "Dillo su WhatsApp".

- La stessa missione della bacheca si può rifare, ma non due volte nello stesso giorno.
- Per cambiare l'elenco (titoli, cose da fare, punti, premi) si modifica il file `docs/js/bacheca.js`: basta chiederlo a Claude a parole.

### I luoghi

- I luoghi di Perdasdefogu (Market Superasso Crai, Posta, Comune, Banca, B&B del Corso, Farmacia, Pasticceria, La Ruota, Il Civico 10 e altri) sono già pronti e si vedono sulla mappa come piccole insegne.
- Le missioni si possono mettere **ovunque**: nella ricerca scrivi una via o un paese (Tortolì, Cagliari, Roma), oppure sposta la mappa e tocca il punto.
- Per salvare un luogo tuo (Casa, il Market, la palestra): scegli il punto nel modulo e tocca "Salva tra i miei luoghi". Resta solo su quel telefono.
- Il tasto **2D / 3D** sulla mappa passa dalla mappa piatta a quella in rilievo.

### Le piante di casa: missioni dentro le stanze

Per le missioni al chiuso ("stendi i panni in balcone", "sistema lo studio") l'app può mostrare la pianta con le stanze da toccare.

- Le piante **non stanno nell'app pubblica**: arrivano sul telefono con un **link privato**, che si apre una volta sola. Da quel momento restano su quel telefono, in "Noi due" alla voce "Piante di casa".
- Nel modulo "Nuova missione", scelto un luogo che ha la pianta (per esempio Casa o il B&B del Corso), compare "In quale stanza?": si tocca la stanza sul disegno, oppure il suo nome sotto. È facoltativo.
- Nella scheda della missione si vede la stanza accesa su una piccola pianta; toccandola si apre in grande.
- Dentro il link della missione viaggia solo il **nome** della stanza, non il disegno. Chi non ha le piante sul telefono legge comunque "Cucina, Casa".

**Dove stanno le piante vere.** Nella cartella `privato` di questo progetto, nel file `casa.json`. Quella cartella è esclusa da GitHub (vedi `.gitignore`): non va mai online.

**Preparare o rifare il link privato:**

```powershell
npm run piante
```

Il comando legge `privato/casa.json` e scrive `privato/link-privato.html`: aprila sul computer, c'è il pulsante "Manda su WhatsApp". Il link va mandato solo a voi due.

**Cambiare una stanza** (un nome, un muro tolto): si modifica `privato/casa.json`, si rilancia `npm run piante` e si riapre il link nuovo sui due telefoni; le piante vecchie vengono sostituite. Il formato è spiegato dall'esempio inventato in `strumenti/esempio-piante.json`: ogni stanza ha un nome e i vertici del suo contorno; i "varchi" sono i tratti senza muro tra due stanze (ambiente unico), disegnati tratteggiati.

## Installarla sulla schermata Home

**Android (Chrome)**
1. Apri l'indirizzo dell'app in Chrome.
2. Tocca i tre puntini in alto a destra.
3. Tocca "Aggiungi a schermata Home" (oppure "Installa app").

In alternativa: dentro l'app, "Noi due", poi "Installa l'app".

**iPhone (Safari)**
1. Apri l'indirizzo dell'app in Safari (non in Chrome).
2. Tocca il pulsante Condividi (il quadrato con la freccia).
3. Tocca "Aggiungi alla schermata Home".

**Nota per iPhone.** Su iPhone l'app installata e Safari tengono i dati separati. Se un link di WhatsApp si apre in Safari invece che nell'app: tieni premuto il messaggio su WhatsApp, "Copia", poi nell'app vai in "Missioni" e tocca "Incolla un link ricevuto".

Una volta installata, l'app si apre anche senza rete e mostra le missioni salvate. La mappa mostra le zone già viste.

## Copia di sicurezza

Le missioni stanno solo sul telefono. Se cambi telefono o svuoti i dati del browser, spariscono. Ogni tanto: "Noi due", "Salva copia". Per rimetterle: "Carica copia". Caricare due volte la stessa copia non crea doppioni.

## Riservatezza

- Nessun tracciamento, nessuna pubblicità, nessun dato su server.
- La parte del link dopo il segno `#` (dove sta la missione) non viene mai mandata a nessun server: la legge solo il telefono che apre il link.
- La mappa arriva da OpenFreeMap e la ricerca indirizzi da Nominatim (OpenStreetMap): a loro arriva solo la zona guardata o l'indirizzo cercato.
- La posizione viene chiesta solo quando tocchi "Quanto dista?" o il mirino, e resta sul telefono.
- Il codice dell'app è pubblico su GitHub. Dentro ci sono solo i due nomi di partenza e i luoghi pubblici del paese. Le missioni no.
- Le piante di casa e il luogo "Casa" non sono nel codice pubblico: stanno nella cartella `privato` (esclusa da GitHub) e sui vostri telefoni. Una prova automatica controlla a ogni `npm test` che non finiscano per sbaglio nella cartella `docs`.
- Il link privato delle piante contiene le piante: chi lo riceve le vede. Mandatelo solo tra voi due.

## Come aggiornare l'app

L'app è la cartella `docs`. Ogni modifica mandata su GitHub va online da sola in un paio di minuti.

Il modo più semplice: apri Claude Code in questa cartella e chiedi la modifica a parole. Claude cambia i file, prova e pubblica.

A mano, dal terminale in questa cartella:

```powershell
npm test
```

```powershell
git add -A
```

```powershell
git commit -m "Descrizione della modifica"
```

```powershell
git push
```

Dopo l'aggiornamento i telefoni prendono la versione nuova alla prima apertura con la rete. Se sembra ancora quella vecchia: chiudi l'app e riaprila.

## Provarla sul computer

```powershell
npm install
```

```powershell
npm run avvia
```

Poi apri http://localhost:4173/docs/ nel browser.

Altri comandi:

- `npm test`: prova le regole dell'app e i link (codifica, decodifica, niente doppioni).
- `npm run giro`: prova il giro completo su due telefoni finti larghi 390 px e salva le schermate in `prove/schermate`.
- `npm run online`: prova il giro sull'indirizzo pubblico vero (dopo un aggiornamento) e salva le schermate in `prove/online`.
- `npm run luogo pasticceria`: fotografa la mappa attorno a un luogo pronto, per controllare che l'insegna sia nel punto giusto (schermate in `prove/luoghi`).
- `npm run componenti`: ricopia mappa, caratteri e icone dentro `docs` (serve solo se si aggiornano).
- `npm run icone`: ridisegna l'icona dell'app.

## Come è fatta

| Cartella o file | Cosa contiene |
| --- | --- |
| `docs/` | L'app pubblicata: pagina, stile, programmi, caratteri, icone |
| `docs/js/logica.js` | Le regole: missioni, punti, classifica (senza schermo, provate dai test) |
| `docs/js/codifica.js` | Come una missione diventa un link e ritorna missione |
| `docs/js/viste.js`, `modulo.js`, `strati.js` | Schermate, modulo "Nuova missione", fogli (arrivo, festa, condivisione) |
| `docs/js/mappa.js`, `stile-mappa.js` | La mappa e il suo stile "Carta dell'isola" |
| `docs/js/luoghi-perdas.js` | I luoghi pronti del paese |
| `docs/js/bacheca.js` | Le missioni già pronte della bacheca |
| `docs/js/piante.js` | Le regole delle piante di casa: disegno, scelta della stanza, link privato (senza nessuna pianta dentro) |
| `privato/` | Le piante vere e il link privato. Mai su GitHub |
| `docs/sw.js` | Fa funzionare l'app senza rete |
| `test/` | Prove automatiche |
| `strumenti/` | Server di prova, prova del giro, preparazione di icone e componenti |
| `proposte/` | Le due proposte grafiche iniziali (scelta la A) |

## Per dopo (solo se serve)

La versione 1 non ha server. Queste cose si possono aggiungere senza rifare l'app: sincronizzazione in tempo reale con un "codice coppia", notifiche, prova fotografica, missioni ricorrenti, premi da riscattare.

## Crediti

Mappa: OpenFreeMap, © OpenMapTiles, dati © OpenStreetMap. Motore della mappa: MapLibre GL JS. Icone: Phosphor. Caratteri: Fraunces e Figtree. Compressione dei link: lz-string.
