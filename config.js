// =========================================================
// CONFIGURAZIONE DEMO iClub: brand e avatar.
// Nessuna chiave API qui: le chiavi si inseriscono dalla pagina (icona ingranaggio)
// e restano solo nel browser (localStorage).
// =========================================================
window.ICLUB_CONFIG = {
  brand: {
    name: "iClub",
    tagline: "AI, innovazione e crescita d'impresa",
    // Logo: sostituire con il file ufficiale (es. "assets/logo-iclub.png")
    logo: "assets/iclub-logo-web.png", // PNG ufficiale ridotto al 50% per il web (originale: assets/iclub-logo.png, 1817x567)
    logoFallbackText: "iClub"
  },
  assistant: { name: "Athena" },
  avatar: {
    // Modalità predefinita: "3d" (TalkingHead) oppure "2d" (immagine con bocca animata)
    mode: "2d",
    // --- 3D opzionale (TalkingHead.js). Avatar di esempio "brunette": licenza CC BY-NC 4.0, solo uso non commerciale ---
    model3d: {
      url: "https://cdn.jsdelivr.net/gh/met4citizen/TalkingHead@1.8/avatars/brunette.glb",
      body: "F",
      lipsyncLang: "fi" // finlandese: fonetica vicina all'italiano (TalkingHead non ha l'italiano)
    },
    // --- 2D: immagine statica con bocca animata sopra ---
    image2d: {
      url: "assets/athena.jpg",   // ritratto di Athena fornito da Riccardo (481x855)
      // linea delle labbra e larghezza bocca, in % dell'immagine (misurate sul file)
      mouth: { x: 53.3, y: 53.0, w: 9 },
      jaw: { w: 26, h: 11, drop: 2.0 }  // mento che si abbassa: larghezza/altezza % e discesa max %
    }
  },
  defaults: {
    provider: "demo",              // "demo" | "openai" | "anthropic"
    openaiModel: "gpt-4o-mini",
    anthropicModel: "claude-sonnet-4-5",
    voice: "browser",              // "browser" (gratis) | "openai" (richiede chiave OpenAI)
    openaiVoice: "nova",
    openaiTtsModel: "gpt-4o-mini-tts"
  }
};
