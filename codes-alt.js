// Page codes Alt : recherche, filtres, copier, favoris, pavé interactif, mini-jeu, impression
{
  const TXT = window.ALT_TXT || {};
  const TABLE = window.ALT_TABLE || {};
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  // Message en bas de l'écran
  const toast = document.getElementById('toast');
  let tt;
  const say = msg => { toast.textContent = msg; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1800); };

  const copy = async text => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {}
      t.remove(); return ok;
    }
  };

  // ---------- Pavé numérique interactif ----------
  const codeEl = document.getElementById('simcode');
  const charEl = document.getElementById('simchar');
  const out = document.getElementById('out');
  let typed = '';

  const lookup = code => {
    if (!code) return '';
    const n = parseInt(code, 10);
    if (code.startsWith('0')) {
      if (n >= 32 && n < 127) return String.fromCharCode(n);
      return TABLE[code.padStart(4, '0')] || '';
    }
    const m = n % 256;
    if (m === 32) return ' ';
    return TABLE[String(m)] || '';
  };
  const showSim = () => {
    codeEl.textContent = 'Alt + ' + (typed || '…');
    const c = lookup(typed);
    charEl.textContent = typed ? (c || '—') : '?';
    charEl.title = typed && !c ? TXT.nochar : '';
  };
  const press = k => {
    if (typed.length >= 4) typed = '';
    typed += k; showSim();
    const b = document.querySelector(`.nk[data-k="${k}"]`);
    if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); }
  };
  document.querySelectorAll('.nk[data-k]').forEach(b => b.addEventListener('click', () => press(b.dataset.k)));
  document.getElementById('rel').addEventListener('click', () => {
    const c = lookup(typed);
    if (c) { out.value += c; }
    typed = ''; showSim();
  });
  document.getElementById('clr').addEventListener('click', () => { typed = ''; out.value = ''; showSim(); });
  document.getElementById('copyout').addEventListener('click', async () => {
    if (out.value && await copy(out.value)) say('✓ ' + out.value);
  });
  document.getElementById('altk').addEventListener('click', e => e.currentTarget.setAttribute('aria-pressed', 'true'));
  // Taper les chiffres au clavier quand on est dans le pavé
  document.querySelector('.sim').addEventListener('keydown', e => {
    if (e.target === out) return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
    if (e.key === 'Enter') { e.preventDefault(); document.getElementById('rel').click(); }
  });
  showSim();

  // Montre le code d'un caractère sur le pavé, touche par touche
  let anim;
  const playCode = code => {
    clearTimeout(anim); typed = ''; showSim();
    [...code].forEach((k, i) => { anim = setTimeout(() => press(k), 180 * (i + 1)); });
  };

  // ---------- Cartes : copier + favoris ----------
  const cards = [...document.querySelectorAll('.ac')];
  let favs = new Set(store.get('tr-favs', []));
  const favN = document.getElementById('favn');
  const paintFavs = () => {
    for (const c of cards) {
      const on = favs.has(c.dataset.c);
      const b = c.querySelector('.fav');
      b.setAttribute('aria-pressed', on); b.textContent = on ? '★' : '☆';
    }
    favN.textContent = favs.size;
  };
  for (const c of cards) {
    c.dataset.n = norm([c.dataset.c, c.querySelector('.nm').textContent, c.dataset.o, c.dataset.codes, c.dataset.codes.replace(/\b0/g, '')].join(' '));
    c.querySelector('.fav').setAttribute('aria-label', (document.documentElement.lang === 'en' ? 'Favorite: ' : 'Favori : ') + c.querySelector('.nm').textContent);
    c.querySelector('.cp').addEventListener('click', async e => {
      const ch = c.dataset.c, first = c.dataset.codes.split(' ')[0], btn = e.currentTarget;
      const ok = await copy(ch);
      btn.classList.add('ok'); setTimeout(() => btn.classList.remove('ok'), 300);
      say(ok ? `${ch === ' ' ? '⍽' : ch} ${TXT.copied} · ${TXT.on_win} : Alt + ${c.dataset.codes.split(' ').join(' / Alt + ')}` : 'Alt + ' + first);
      playCode(first);
    });
    c.querySelector('.fav').addEventListener('click', () => {
      const ch = c.dataset.c;
      favs.has(ch) ? favs.delete(ch) : favs.add(ch);
      store.set('tr-favs', [...favs]); paintFavs();
      if (mode === 'fav') filter();
    });
  }
  paintFavs();

  // ---------- Recherche + filtres ----------
  const q = document.getElementById('qa');
  const none = document.getElementById('nonea');
  const sections = [...document.querySelectorAll('section.cat')];
  const chips = [...document.querySelectorAll('.chip[data-f]')];
  let mode = 'all';
  const filter = () => {
    const words = norm(q.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const c of cards) {
      let ok = words.every(w => c.dataset.n.includes(w));
      if (mode === 'fav') ok = ok && favs.has(c.dataset.c);
      else if (mode !== 'all') ok = ok && c.dataset.cat === mode;
      c.classList.toggle('hide', !ok);
      if (ok) shown++;
    }
    for (const s of sections) s.classList.toggle('hide', !s.querySelector('.ac:not(.hide)'));
    none.style.display = shown ? 'none' : 'block';
  };
  q.addEventListener('input', filter);
  for (const ch of chips) ch.addEventListener('click', () => {
    mode = ch.dataset.f;
    chips.forEach(x => x.setAttribute('aria-pressed', x === ch));
    filter();
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; filter(); }
  });
  document.getElementById('printb').addEventListener('click', () => window.print());

  // ---------- Mini-jeu ----------
  const box = document.getElementById('qbox');
  const pool = window.ALT_QUIZ || [];
  let round = 0, score = 0, list = [];
  const best = () => store.get('tr-quiz-best', 0);
  const start = () => {
    list = [...pool].sort(() => Math.random() - .5).slice(0, 10);
    round = 0; score = 0; ask();
  };
  const ask = () => {
    if (round >= list.length) {
      if (score > best()) store.set('tr-quiz-best', score);
      box.innerHTML = `<p class="qch">${score}/10</p><p class="qmeta">${TXT.q_best} : ${best()}/10</p><button type="button" class="btn red" id="qagain">${TXT.q_again}</button>`;
      document.getElementById('qagain').onclick = start;
      return;
    }
    const [ch, codes] = list[round];
    box.innerHTML = `<p class="qmeta">${TXT.q_round} ${round + 1}/10 · ${TXT.q_score} : ${score}</p>
      <div class="qch">${ch}</div>
      <label for="qin">${TXT.q_type}</label>
      <div class="qrow"><span><kbd>Alt</kbd> +</span><input id="qin" inputmode="numeric" maxlength="4" autocomplete="off">
      <button type="button" class="btn red" id="qok">${TXT.q_check}</button><button type="button" class="btn" id="qhint">${TXT.q_hint}</button></div>
      <p class="qerr" id="qerr"></p>`;
    const inp = document.getElementById('qin'), err = document.getElementById('qerr');
    inp.focus({ preventScroll: true });
    inp.addEventListener('input', () => { err.textContent = ''; });
    const check = () => {
      const v = inp.value.trim();
      if (!/^\d{1,4}$/.test(v)) { err.textContent = TXT.q_empty; inp.focus(); return; }
      const ok = codes.includes(v);
      if (ok) score++;
      box.querySelector('.qrow').innerHTML = `<p class="qmsg">${ok ? '✓ ' + TXT.q_ok : '✗ ' + TXT.q_no + ' Alt + ' + codes.join(' / Alt + ')}</p>`;
      err.remove();
      round++; setTimeout(ask, ok ? 900 : 2200);
    };
    document.getElementById('qok').onclick = check;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    document.getElementById('qhint').onclick = () => { err.textContent = `${TXT.q_first} ${codes[0][0]}… (${codes[0].length} ${TXT.q_digits})`; };
  };
  document.getElementById('qstart').addEventListener('click', start);
}
