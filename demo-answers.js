// Risposte preparate per la "modalità demo" (funzionano senza chiave API).
export const DEMO = [
  {
    q: "Da dove inizia una PMI con l'intelligenza artificiale?",
    keys: ["inizi", "partire", "cominci", "primo passo", "dove"],
    voce: "Si parte da un processo, non da uno strumento. Scegli un'attività ripetitiva che oggi costa tempo, misura quanto tempo richiede, e prova l'AI solo lì per due settimane. Se il risultato regge, lo standardizzi e lo insegni al team.",
    cards: [
      ["concetto", "Prima il processo", "L'AI dà valore quando migliora un'attività precisa, con un inizio e una fine chiari."],
      ["esempio", "Esempio in una PMI", "Ipotesi: l'ufficio commerciale impiega ore per scrivere le offerte. Si parte da lì, con un modello di prompt condiviso."],
      ["dato", "Misura prima e dopo", "Annota il tempo medio di oggi. Senza un punto di partenza non puoi dire se l'AI ti ha fatto risparmiare."],
      ["passo", "Prossimo passo", "Scegli un solo processo questa settimana e fai una prova di due settimane con due persone."]
    ]
  },
  {
    q: "Come si scrive un prompt efficace?",
    keys: ["prompt", "scriv", "chiedere", "domanda"],
    voce: "Un prompt efficace è un buon brief. Dai un ruolo, il contesto, il compito preciso e il formato che vuoi in uscita. Poi rileggi la risposta e correggi il tiro con una seconda richiesta mirata.",
    cards: [
      ["concetto", "Il prompt è un brief", "Ruolo, contesto, compito, formato: le stesse informazioni che daresti a un collaboratore nuovo."],
      ["esempio", "Esempio pratico", "Agisci come responsabile acquisti di una PMI meccanica. Confronta queste tre offerte e restituisci una tabella con prezzo, tempi e rischi."],
      ["attenzione", "Verifica sempre", "L'AI può sbagliare con sicurezza. Numeri, nomi e norme vanno controllati prima di usarli."],
      ["passo", "Prossimo passo", "Salva i prompt che funzionano in un documento condiviso, così il team li riusa."]
    ]
  },
  {
    q: "Cos'è l'AI Act e cosa cambia per un'azienda?",
    keys: ["ai act", "normativ", "legge", "regolament", "europ"],
    voce: "L'AI Act è il regolamento europeo sull'intelligenza artificiale. Classifica i sistemi per livello di rischio e chiede regole più severe dove il rischio è più alto. Per tutte le aziende che usano l'AI c'è già un primo obbligo: formare le persone che la usano.",
    cards: [
      ["concetto", "Approccio basato sul rischio", "Più alto è il rischio del sistema per le persone, più numerosi sono gli obblighi."],
      ["dato", "Alfabetizzazione AI", "Dal 2 febbraio 2025 chi usa sistemi di AI deve garantire un livello adeguato di competenze del personale."],
      ["esempio", "Esempio in una PMI", "Ipotesi: un'azienda usa un chatbot per i clienti. Deve sapere che strumento usa, per cosa, e formare chi lo gestisce."],
      ["passo", "Prossimo passo", "Fai l'inventario degli strumenti AI già usati in azienda, anche quelli adottati dai singoli."]
    ]
  },
  {
    q: "Che differenza c'è tra un chatbot e un agente AI?",
    keys: ["agent", "chatbot", "differenz", "automazion"],
    voce: "Un chatbot risponde. Un agente agisce: riceve un obiettivo, usa strumenti come email, gestionale o calendario, e porta a termine più passaggi da solo. Per questo un agente va progettato con regole chiare e punti di controllo umani.",
    cards: [
      ["concetto", "Rispondere contro agire", "Il chatbot produce testo. L'agente esegue una sequenza di azioni verso un obiettivo."],
      ["esempio", "Esempio in una PMI", "Ipotesi: un agente legge le richieste di preventivo, recupera i dati dal gestionale e prepara la bozza da far approvare."],
      ["attenzione", "Controllo umano", "Le azioni che escono dall'azienda, come invii o pagamenti, devono passare da una persona."],
      ["passo", "Prossimo passo", "Disegna il processo su carta, passo per passo, prima di automatizzarlo."]
    ]
  }
];
export const DEMO_FALLBACK = {
  voce: "Sono in modalità demo, quindi rispondo solo alle domande preparate. Per domande libere, apri le impostazioni con l'ingranaggio e inserisci una chiave API.",
  cards: [
    ["concetto", "Modalità demo attiva", "Le risposte libere richiedono una chiave OpenAI o Anthropic, da inserire una sola volta."],
    ["passo", "Prova una domanda pronta", "Usa i pulsanti sotto la casella di testo per vedere Athena in azione."]
  ]
};
