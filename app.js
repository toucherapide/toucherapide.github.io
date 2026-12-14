{
  // Normalise le texte : minuscules, sans accents
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const input = document.getElementById('q');
  const none = document.getElementById('none');

  if (input) {
    const rows = [...document.querySelectorAll('main tbody tr, main details')];
    rows.forEach(r => { r.dataset.t = norm(r.textContent); });
    const sections = [...document.querySelectorAll('main section[data-s]')];

    const filter = () => {
      const words = norm(input.value).split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const r of rows) {
        const ok = words.every(w => r.dataset.t.includes(w));
        r.classList.toggle('hide', !ok);
        if (ok) shown++;
        if (r.tagName === 'DETAILS') r.open = ok && words.length > 0;
      }
      for (const s of sections) {
        const any = s.querySelector('tbody tr:not(.hide), details:not(.hide)');
        s.classList.toggle('hide', !any);
      }
      if (none) none.style.display = shown ? 'none' : 'block';
    };
    input.addEventListener('input', filter);

    // Raccourci clavier « / » pour aller dans la recherche
    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement !== input) { e.preventDefault(); input.focus(); }
      if (e.key === 'Escape' && document.activeElement === input) { input.value = ''; filter(); }
    });
  }

  // Sur mobile, chaque cellule des tableaux à 3 colonnes affiche le nom de sa colonne
  for (const t of document.querySelectorAll('main table')) {
    const heads = [...t.querySelectorAll('thead th')].map(th => th.textContent);
    if (heads.length < 3) continue;
    for (const tr of t.querySelectorAll('tbody tr'))
      [...tr.cells].forEach((c, i) => { if (i > 0 && !c.dataset.l) c.dataset.l = heads[i]; });
  }

  // Boutons « Copier » sur chaque ligne de raccourci
  for (const td of document.querySelectorAll('main tbody td:first-child')) {
    const b = document.createElement('button');
    b.className = 'copy';
    b.type = 'button';
    b.textContent = 'Copier';
    b.addEventListener('click', async () => {
      const text = td.querySelector('.k')?.textContent.replace(/\s+/g, ' ').trim() || '';
      try { await navigator.clipboard.writeText(text); b.textContent = 'Copié'; }
      catch { b.textContent = 'Échec'; }
      setTimeout(() => { b.textContent = 'Copier'; }, 1400);
    });
    td.appendChild(b);
  }
}

// Bouton mode sombre / clair (toutes les pages)
{
  const root = document.documentElement;
  const fr = root.lang !== 'en';
  const bar = document.querySelector('.top .in');
  if (bar) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'themeb';
    const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const paint = () => { b.textContent = isDark() ? (fr ? '☀ Mode clair' : '☀ Light mode') : (fr ? '☾ Mode sombre' : '☾ Dark mode'); };
    b.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try { localStorage.setItem('tr-theme', root.dataset.theme); } catch {}
      paint();
    });
    paint(); bar.appendChild(b);
  }
}
