# Cinema Deck AR — carta pilota F04
Originale: Fantascienza, carta 4, revisione 20/12/2026. La bitmap è quella fornita da Simone. Ritaglio centrale nel riquadro di progetto, senza deformazioni. Carta fisica 63×88 mm; stampa A4 100%.

Sito statico: index.html e ar.html scanner diretto; preview.html anteprima senza fotocamera. MindAR 1.2.5 / A-Frame 1.5.0, entrambi distribuiti localmente. Si usa il target compilato dal fronte esatto, non il QR placeholder. Effetto Canvas di sei secondi, senza audio: astronauta ritagliato su un livello rigido, corridoio su un secondo livello, pannelli luminosi sequenziali e glint leggero soltanto sul titolo. Nessuna deformazione a maglia. Nessun caricamento del video della fotocamera. Mantenere il fronte invariato durante il test. Il movimento resta attivo in un ciclo di 6 secondi senza pausa o ritorno al fotogramma statico; al riaggancio continua la stessa fase temporale. Il loop usa una composizione 2.5D a due piani, non una modellazione 3D del soggetto.

Prova su iPhone: aprire il link HTTPS in Safari, stampare il PDF A4 in dimensioni reali (100%), inquadrare la carta completa, testare inclinazione, perdita e riaggancio, confronto con una carta vicina. Se non funziona, testare la registrazione target prima di estendere l'animazione. Il QR placeholder resta invariato. Installa la web app su iPhone con Safari → Condividi → Aggiungi alla schermata Home → Apri come app web. Al lancio mobile lo scanner prova ad avviare la camera; iOS può richiedere nuovamente il permesso. Non serve riscanalizzare il QR per ogni carta.



**Revisione GPU**: due texture statiche 960×1256 con maschera antialias, compositing in shader GLSL, luci e titolo sullo stesso clock ciclico. Il browser non ricostruisce più la silhouette né trasferisce una tela completa a ogni frame. Skin/movimento restano gli stessi, filtro del tracker regolato per attenuare il jitter, ritest fisico su iPhone necessario. Anteprima con lo stesso shader quando WebGL è disponibile; fallback Canvas. L'originale bitmap resta della risoluzione fornita: l'interpolazione non genera nuovi dettagli.

**Carta digitale opaca**: dal PDF vettoriale originale, fronte rasterizzato a 1260×1760 px. Un unico piano è leggermente più grande della carta fisica (105%) per tollerare piccoli errori di registrazione. Il compositing è interamente digitale, senza trasparenza o dissolvenza sul testo fisico. SEAT, ROW, RELEASE, BOX OFFICE e linee restano statici; la bitmap mantiene il movimento continuo di sei secondi, il titolo riceve soltanto un riflesso discreto. Tracking fisico su iPhone da confermare. GitHub ospita il sorgente, GitHub Pages non è attivo.


**App pubblica:** https://cinema-deck-ar-2001.rocky-swift-5190.chatgpt.site
Per avviare in locale: `python -m http.server 8000`. Aprire http://localhost:8000. GitHub Pages disabilitato.
