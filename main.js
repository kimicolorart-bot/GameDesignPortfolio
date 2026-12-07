import { projects, CATEGORIES, buttonSets } from './data/projects.js';

const published = projects.filter((p) => p.published);
const byId = new Map(published.map((p) => [p.id, p]));
const $ = (sel, root = document) => root.querySelector(sel);

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tagHtml = (p) => `<span class="tag tag-${p.authorship}">${esc(p.authorshipLabel)}</span>`;

/* ---------- 重點案例 ---------- */
function renderFeatured() {
  const list = $('#featured-list');
  list.innerHTML = published.filter((p) => p.featured).map((p, i) => {
    const img = p.featureImage || p.cover;
    return `
    <article class="feature">
      <button class="feature-media${p.authorship === 'licensed-extension' ? ' is-dark' : ''}" type="button" data-open="${p.id}" aria-label="查看案例：${esc(p.title)}">
        <img src="${img.src}" width="${img.w}" height="${img.h}" alt="${esc(img.alt)}" loading="lazy">
      </button>
      <div>
        <p class="feature-num">CASE 0${i + 1}</p>
        <h3>${esc(p.title)}：${esc(p.subtitle)}</h3>
        <div class="tags">${tagHtml(p)}</div>
        <p style="margin-top:12px">${esc(p.direction)}</p>
        <button class="btn btn-primary" type="button" data-open="${p.id}">查看案例</button>
      </div>
    </article>`;
  }).join('');
}

/* ---------- 作品區與篩選 ---------- */
let currentFilter = 'all';

function renderWorks() {
  $('#filters').innerHTML = CATEGORIES.map((c) =>
    `<button class="filter-btn" type="button" data-filter-btn="${c.id}" aria-pressed="${c.id === currentFilter}">${esc(c.label)}</button>`).join('');
  $('#work-grid').innerHTML = published.map((p) => `
    <li class="work-card" data-cats="${p.categories.join(' ')}">
      <div class="work-thumb${p.cover.w < 500 ? ' fit' : ''}">
        <img src="${p.cover.src}" width="${p.cover.w}" height="${p.cover.h}" alt="${esc(p.cover.alt)}" loading="lazy"${p.cover.pos ? ` style="object-position:${p.cover.pos}"` : ''}>
      </div>
      <div class="work-info">
        <div class="tags">${tagHtml(p)}</div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.summary)}</p>
        <button class="work-open" type="button" data-open="${p.id}">查看案例<span class="visually-hidden">：${esc(p.title)}</span></button>
      </div>
    </li>`).join('');
  applyFilter(currentFilter);
}

function applyFilter(id) {
  currentFilter = id;
  document.querySelectorAll('[data-filter-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filterBtn === id)));
  let n = 0;
  document.querySelectorAll('.work-card').forEach((card) => {
    const show = id === 'all' || card.dataset.cats.split(' ').includes(id);
    card.hidden = !show;
    if (show) n++;
  });
  const label = CATEGORIES.find((c) => c.id === id)?.label ?? '全部';
  $('#filter-status').textContent = `${label}：${n} 組作品`;
}

/* ---------- UI 細節：按鈕狀態 ---------- */
function renderButtonDemos() {
  $('#button-demos').innerHTML = buttonSets.map((set, si) => `
    <div class="btn-set">
      <h4>${esc(set.label)}</h4>
      <div class="state-table">
        <span></span><span class="state-head">預設</span><span class="state-head">滑鼠移入</span><span class="state-head">目前選取</span>
        ${set.buttons.map((b) => `
          <span>${esc(b.name)}</span>
          ${['', '_hover', '_now'].map((s) => `<img src="${b.base}${s}.png" width="${set.w}" height="${set.h}" alt="${esc(b.name)}按鈕：${s === '' ? '預設' : s === '_hover' ? '滑鼠移入' : '目前選取'}狀態">`).join('')}
        `).join('')}
      </div>
      <div class="demo-nav" role="group" aria-label="${esc(set.label)}按鈕狀態示範">
        <span class="demo-nav-label">互動示範：</span>
        ${set.buttons.map((b, bi) => `
          <button class="demo-btn" type="button" data-set="${si}" data-btn="${bi}" aria-pressed="${bi === 0}">
            <img src="${b.base}${bi === 0 ? '_now' : ''}.png" width="${set.w}" height="${set.h}" alt="${esc(b.name)}">
          </button>`).join('')}
      </div>
    </div>`).join('');
}

function demoImgState(btn, hover) {
  const set = buttonSets[btn.dataset.set];
  const b = set.buttons[btn.dataset.btn];
  const pressed = btn.getAttribute('aria-pressed') === 'true';
  btn.querySelector('img').src = `${b.base}${pressed ? '_now' : hover ? '_hover' : ''}.png`;
}

function bindButtonDemos() {
  const root = $('#button-demos');
  const enter = (e) => { const btn = e.target.closest('.demo-btn'); if (btn) demoImgState(btn, true); };
  const leave = (e) => { const btn = e.target.closest('.demo-btn'); if (btn && !btn.contains(e.relatedTarget)) demoImgState(btn, false); };
  root.addEventListener('mouseover', enter);
  root.addEventListener('mouseout', leave);
  root.addEventListener('focusin', enter);
  root.addEventListener('focusout', (e) => { const btn = e.target.closest('.demo-btn'); if (btn) demoImgState(btn, false); });
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('.demo-btn');
    if (!btn) return;
    root.querySelectorAll(`.demo-btn[data-set="${btn.dataset.set}"]`).forEach((o) => {
      o.setAttribute('aria-pressed', String(o === btn));
      demoImgState(o, o === btn);
    });
  });
}

/* ---------- 案例詳細檢視 ---------- */
const dialog = $('#project-dialog');
let lastTrigger = null;
let openedByApp = false;

function figureHtml(img) {
  const cls = ['figure', img.tall && 'is-tall', img.small && 'is-small'].filter(Boolean).join(' ');
  return `
    <figure class="${cls}">
      <button class="fig-btn" type="button" data-zoom="${img.src}" data-caption="${esc(img.caption)}" aria-label="放大檢視：${esc(img.alt)}">
        <img src="${img.src}" width="${img.w}" height="${img.h}" alt="${esc(img.alt)}" loading="lazy">
      </button>
      <figcaption>${img.tag ? `<span class="tag tag-plain">${esc(img.tag)}</span>` : ''}<span>${esc(img.caption)}</span><span class="fig-zoom-hint">點圖看完整尺寸</span></figcaption>
    </figure>`;
}

function renderProject(p) {
  const idx = published.indexOf(p);
  const next = published[(idx + 1) % published.length];
  const [first, ...rest] = p.images;
  $('#pd-bar-title').textContent = `${p.title}｜${p.subtitle}`;
  $('#pd-body').innerHTML = `
    <header class="pd-head">
      <div class="tags">${tagHtml(p)}</div>
      <h2 id="pd-title">${esc(p.title)}：${esc(p.subtitle)}</h2>
      <p class="pd-summary">${esc(p.summary)}</p>
    </header>
    <dl class="pd-meta">
      <dt>作者分工</dt><dd>${esc(p.authorshipLabel)}</dd>
      <dt>負責項目</dt><dd>${esc(p.role)}</dd>
    </dl>
    <section class="pd-direction"><h3>任務與設計方向</h3><p>${esc(p.direction)}</p></section>
    <div class="pd-section">${figureHtml(first)}</div>
    <section class="pd-section pd-breakdown"><h3>設計拆解</h3>
      <ol>${p.breakdown.map((b) => `<li><strong>${esc(b.title)}</strong><p>${esc(b.text)}</p></li>`).join('')}</ol>
    </section>
    <section class="pd-section pd-gallery"><h3>完整畫面與應用</h3>${rest.map(figureHtml).join('')}</section>
    <p class="pd-credit">${esc(p.credit)}</p>
    <nav class="pd-next" aria-label="下一個案例">
      <span>下一個案例</span>
      <button class="btn btn-ghost" type="button" data-open="${next.id}">${esc(next.title)}：${esc(next.subtitle)} →</button>
    </nav>`;
  dialog.scrollTop = 0;
}

function showProject(id) {
  const p = byId.get(id);
  if (!p) { closeDialogOnly(); return; }
  renderProject(p);
  if (!dialog.open) dialog.showModal();
  $('#pd-close').focus();
}

function closeDialogOnly() {
  if (lightbox.open) lightbox.close();
  if (dialog.open) dialog.close();
}

function requestOpen(id, trigger) {
  const hash = `#project/${id}`;
  if (dialog.open) {
    // 案例之間切換：取代目前網址，不增加歷史紀錄，關閉時一次回到原頁
    history.replaceState(null, '', hash);
    showProject(id);
    return;
  }
  lastTrigger = trigger || null;
  openedByApp = true;
  if (location.hash === hash) route(); else location.hash = hash;
}

function requestClose() {
  if (openedByApp) {
    history.back(); // 回到開啟前的網址，hashchange 會關閉
  } else {
    history.replaceState(null, '', location.pathname + location.search);
    closeDialogOnly();
  }
}

dialog.addEventListener('close', () => {
  document.body.style.overflow = '';
  openedByApp = false;
  const t = lastTrigger;
  lastTrigger = null;
  if (t && document.contains(t)) t.focus();
  else $('#main').focus({ preventScroll: true });
});
dialog.addEventListener('cancel', (e) => { e.preventDefault(); requestClose(); });
$('#pd-close').addEventListener('click', requestClose);
dialog.addEventListener('click', (e) => { if (e.target === dialog) requestClose(); });

function route() {
  const m = location.hash.match(/^#project\/([\w-]+)$/);
  if (m) { document.body.style.overflow = 'hidden'; showProject(m[1]); }
  else closeDialogOnly();
}
window.addEventListener('hashchange', route);

/* ---------- 完整圖檢視 ---------- */
const lightbox = $('#lightbox');
let lbTrigger = null;
function openLightbox(src, caption, trigger) {
  lbTrigger = trigger;
  const img = $('#lb-img');
  const stage = $('#lb-stage');
  img.src = src;
  img.alt = caption || '完整圖片';
  $('#lb-caption').textContent = caption || '';
  const tall = trigger?.querySelector('img');
  const ratio = tall ? tall.getAttribute('height') / tall.getAttribute('width') : 1;
  stage.classList.toggle('is-fit', ratio < 1.6);
  stage.scrollTop = 0;
  lightbox.showModal();
  $('#lb-close').focus();
}
lightbox.addEventListener('cancel', (e) => { e.preventDefault(); lightbox.close(); });
lightbox.addEventListener('close', () => { if (lbTrigger) lbTrigger.focus(); lbTrigger = null; });
$('#lb-close').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', (e) => { if (e.target === lightbox || e.target.id === 'lb-stage') lightbox.close(); });

/* ---------- 事件委派 ---------- */
document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) { e.preventDefault(); requestOpen(open.dataset.open, open); return; }

  const zoom = e.target.closest('[data-zoom]');
  if (zoom) { openLightbox(zoom.dataset.zoom, zoom.dataset.caption, zoom); return; }

  const fb = e.target.closest('[data-filter-btn]');
  if (fb) { applyFilter(fb.dataset.filterBtn); return; }

  const navFilter = e.target.closest('a[data-filter]');
  if (navFilter) applyFilter(navFilter.dataset.filter);
});

/* ---------- 啟動 ---------- */
renderFeatured();
renderWorks();
renderButtonDemos();
bindButtonDemos();
route(); // 直接開啟深連結時 openedByApp 為 false，關閉時改用 replaceState 清除網址
