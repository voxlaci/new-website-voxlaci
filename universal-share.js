(() => {
  if (document.querySelector(".universal-share")) return;
  const getCopy = () => ({
    en: ["Share this page", "Open sharing options", "Copy link", "More options…", "Link copied", "Open Instagram", "Would you like to share this page?", "Close", "Discover VoxLaci — together we are more than music."],
    es: ["Compartir esta página", "Abrir opciones para compartir", "Copiar enlace", "Más opciones…", "Enlace copiado", "Abre Instagram", "¿Quieres compartir esta página?", "Cerrar", "Descubre VoxLaci: juntos somos más que música."],
    fr: ["Partager cette page", "Ouvrir les options de partage", "Copier le lien", "Plus d’options…", "Lien copié", "Ouvrez Instagram", "Souhaitez-vous partager cette page ?", "Fermer", "Découvrez VoxLaci : ensemble, nous sommes plus que de la musique."],
    it: ["Condividi questa pagina", "Apri le opzioni di condivisione", "Copia il link", "Altre opzioni…", "Link copiato", "Apri Instagram", "Vuoi condividere questa pagina?", "Chiudi", "Scopri VoxLaci: insieme siamo più della musica."],
    zh: ["分享此页面", "打开分享选项", "复制链接", "更多选项…", "链接已复制", "打开 Instagram", "想分享此页面吗？", "关闭", "了解 VoxLaci：在一起，我们不止是音乐。"]
  })[document.documentElement.lang.split("-")[0]] || ["Partilhar esta página", "Abrir opções de partilha", "Copiar ligação", "Mais opções…", "Ligação copiada", "Abra o Instagram", "Gostaria de partilhar esta página?", "Fechar", "Descubra a VoxLaci — mais do que unirmos vozes, transformamos mundos."];
  const dock = document.createElement("nav");
  dock.className = "universal-share";
  dock.innerHTML = `<button type="button" aria-label="Abrir opções de partilha" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg></button><div class="universal-share-menu" hidden><a data-network="whatsapp" target="_blank" rel="noopener">WhatsApp</a><a data-network="facebook" target="_blank" rel="noopener">Facebook</a><button data-network="instagram" type="button">Instagram · copiar ligação</button><a data-network="email">Email</a><button data-network="copy" type="button">Copiar ligação</button><button data-network="native" type="button">Mais opções…</button></div>`;
  document.body.appendChild(dock);
  const trigger = dock.querySelector(":scope > button");
  const menu = dock.querySelector(".universal-share-menu");
  function localize() {
    const [label, open, copy, more, , , question, close, intro] = getCopy();
    dock.setAttribute("aria-label", label);
    trigger.setAttribute("aria-label", open);
    dock.querySelector('[data-network="instagram"]').textContent = `Instagram · ${copy}`;
    dock.querySelector('[data-network="copy"]').textContent = copy;
    dock.querySelector('[data-network="native"]').textContent = more;
    const pageUrl = encodeURIComponent(location.href);
    const message = encodeURIComponent(intro);
    dock.querySelector('[data-network="whatsapp"]').href = `https://wa.me/?text=${message}%20${pageUrl}`;
    dock.querySelector('[data-network="facebook"]').href = `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`;
    dock.querySelector('[data-network="email"]').href = `mailto:?subject=${encodeURIComponent(document.title)}&body=${message}%20${pageUrl}`;
    const nudge = document.querySelector(".share-nudge");
    if (nudge?.firstChild?.nodeType === 3) {
      nudge.firstChild.textContent = question;
      nudge.querySelector("button")?.setAttribute("aria-label", close);
    }
  }
  localize();
  document.addEventListener("voxlaci:langchange", localize);
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    trigger.setAttribute("aria-expanded", String(!menu.hidden));
  });
  menu.addEventListener("click", (event) => event.stopPropagation());
  document.addEventListener("click", () => {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  });
  dock.querySelector('[data-network="copy"]').addEventListener("click", async (event) => {
    const button = event.currentTarget;
    await navigator.clipboard.writeText(location.href);
    button.textContent = `${getCopy()[4]} ✓`;
  });
  dock.querySelector('[data-network="instagram"]').addEventListener("click", async (event) => {
    const button = event.currentTarget;
    await navigator.clipboard.writeText(location.href);
    const [, , , , copied, instagram] = getCopy();
    button.textContent = `${copied} · ${instagram} ✓`;
    setTimeout(() => window.open("https://www.instagram.com/", "_blank", "noopener"), 250);
  });
  const native = dock.querySelector('[data-network="native"]');
  if (!navigator.share) native.hidden = true;
  native.addEventListener("click", async () => {
    try { await navigator.share({title: document.title, url: location.href}); } catch (_) {}
  });
  if (!sessionStorage.getItem("voxlaci-share-nudge")) {
    setTimeout(() => {
      const [, , , , , , question, close] = getCopy();
      const nudge = document.createElement("aside");
      nudge.className = "share-nudge";
      const dismiss = document.createElement("button");
      dismiss.setAttribute("aria-label", close);
      dismiss.textContent = "×";
      nudge.append(question, dismiss);
      document.body.appendChild(nudge);
      sessionStorage.setItem("voxlaci-share-nudge", "1");
      nudge.querySelector("button").addEventListener("click", () => nudge.remove());
      setTimeout(() => nudge.remove(), 9000);
    }, 35000);
  }
})();
