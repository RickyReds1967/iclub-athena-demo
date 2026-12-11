# Athena | Demo avatar parlante iClub

Pagina singola, nessun server: avatar che parla con labiale sincronizzato e risposte in schede visive.

## Avvio rapido (aula)
1. Apri il link in **Google Chrome** (desktop). Consigliato: audio del PC collegato alle casse.
2. Senza chiave funziona subito la **modalità demo** (4 domande pronte, pulsanti sotto la casella).
3. Per domande libere: icona **ingranaggio** > Motore risposte OpenAI o Anthropic > incolla la chiave > Salva. La chiave resta solo in questo browser (localStorage), domani è ancora lì.
4. Dettatura: clic sul **microfono** blu, consenti l'accesso al microfono la prima volta, parla. Alla fine della frase la domanda parte da sola. In alternativa scrivi e premi Invio.
5. **Stop** (o tasto Esc) ferma voce e risposta.

## Voce
- *Voce del browser*: gratuita, usa la voce italiana di Chrome. Labiale stimato sul testo.
- *Voce OpenAI*: più naturale, richiede chiave OpenAI (costo a consumo). Labiale sull'audio reale.

## Avatar
- **3D** (predefinito): TalkingHead.js con avatar di esempio "brunette" (licenza CC BY-NC 4.0, uso non commerciale).
- **2D**: un'immagine con bocca animata. Impostazioni > Avatar 2D > carica la foto > regola "Bocca (x, y, larghezza %)".

## Personalizzazione brand
- Colori e font: solo `theme.css`.
- Logo, nomi, avatar predefinito, posizione bocca: solo `config.js`.

## Uso in locale (senza internet per la pagina)
Serve comunque internet per librerie, avatar 3D e AI. Su Windows: doppio clic sul file avvia-demo.bat incluso nello zip (richiede Python installato), poi si apre la pagina su localhost porta 8765.
