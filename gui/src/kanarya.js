'use strict';
const $ = id => document.getElementById(id);
const defaultMode = 3;
let current = defaultMode, busy = false, updating = false, folder = "", items = [], logs = [];
function post(type, data = {}) {
  if (window.ipc) window.ipc.postMessage(JSON.stringify({type, ...data}));
}
function icon(name) {
  return '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
}
function mode(n) {
  if (busy || ![1,2,3].includes(n)) return;
  current = n;
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.mode === n));
  try { localStorage.setItem('kanarya-mode', String(n)); } catch (_) {}
}
function settings(open) {
  $('overlay').hidden = !open;
  $('shell').inert = open;
  if (open) {
    $('logs').textContent = logs.join('\n');
    $('logs').scrollTop = $('logs').scrollHeight;
    $('sheet').querySelector('button').focus();
  }
}
window.handleBack = () => {
  if (!$('overlay').hidden) settings(false);
  else return false;
  return true;
};
window.addEventListener('keydown', e => { if (e.key === 'Escape') window.handleBack(); });
function openFolder(path=folder) { post('open_folder',{path}); }
function clearFiles() {
  items = [];
  renderFiles();
}
function renderFiles() {
  $('empty').hidden = items.length > 0;
  $('clear').hidden = !items.length;
  const root = $('files');
  root.textContent = '';
  for (const file of items) {
    const row = document.createElement('button');
    row.className = 'file';
    row.title = 'Klasörü aç · ' + file.file;
    row.innerHTML = '<span class="thumb">' + icon(file.file.endsWith('.mp3') ? 'music' : 'video') +
      '</span><span><b></b><small></small></span>' + icon('folder');
    row.querySelector('b').textContent = file.file;
    row.querySelector('small').textContent = file.bytes ? (file.bytes / 1048576).toLocaleString('tr-TR',{maximumFractionDigits:1}) + ' MB' : 'Klasörü aç';
    row.onclick = () => openFolder(file.folder);
    root.appendChild(row);
  }
}
function controls() {
  $('start').hidden = busy;
  $('progress').hidden = !busy;
  $('choose').disabled = $('url').disabled = $('paste').disabled = busy;
  document.querySelectorAll('[data-mode]').forEach(b => b.disabled = busy);
  $('start').disabled = updating;
  $('update').disabled = busy || updating;
  $('update').textContent = updating ? 'Güncelleniyor…' : 'yt-dlp’yi güncelle';
}
function notice(text='', error=false) {
  $('notice').hidden = !text;
  $('notice').className = error ? 'error' : '';
  $('notice').textContent = text;
}
function log(text) {
  logs.push(text.slice(0,1200));
  if (logs.length > 200) logs.shift();
  if (!$('overlay').hidden) {
    $('logs').textContent = logs.join('\n');
    $('logs').scrollTop = $('logs').scrollHeight;
  }
}
function update() {
  if (busy || updating) return;
  updating = true;
  $('result').textContent = '';
  controls();
  post('update_system');
}
function changed() {
  $('paste').innerHTML = $('url').value ? icon('close') : icon('paste') + 'Yapıştır';
  $('paste').setAttribute('aria-label', $('url').value ? 'Temizle' : 'Yapıştır');
  notice();
}
$('url').oninput = changed;
$('paste').addEventListener('click', () => {
  if ($('url').value) {
    $('url').value = '';
    changed();
  } else post('paste_clipboard');
});
function begin() {
  busy = true;
  notice();
  $('stage').textContent = 'Bağlanıyor…';
  $('fill').style.width = '0%';
  for (const id of ['speed','eta','size','percent']) $(id).textContent = '';
  controls();
}
$('form').onsubmit = e => {
  e.preventDefault();
  if (busy || updating) return;
  const url = $('url').value.trim();
  if (!url) {
    notice('Önce bir video bağlantısı yapıştır.', true);
    $('url').focus();
    return;
  }
  $('url').blur();
  begin();
  post('start_download',{url,mode:current,target_dir:folder});
  $('progress').scrollIntoView({block:'nearest'});
};
function message(raw) {
  if (/certain audiences|available to everyone|Restricted Video/i.test(raw))
    return 'Instagram bu videoya erişimi sınırlıyor. Kanarya oturum açmadan bu videoyu indiremiyor.';
  if (/login required|sign in|log in/i.test(raw)) return 'Bu video için oturum açılması gerekiyor.';
  if (/unsupported url/i.test(raw)) return 'Bu bağlantı desteklenmiyor.';
  if (/requested format is not available/i.test(raw)) return current === 3
    ? '1080p sınırına uygun bir biçim bulunamadı. MAX ile tekrar dene.'
    : 'Bu kalite kullanılamıyor. Başka bir indirme modu seç.';
  if (/timed out|unable to download|network is unreachable/i.test(raw)) return 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.';
  if (/Hata kodu/.test(raw)) return 'İndirme başarısız. Ayrıntılar için Ayarlar’daki sistem günlüğüne bak.';
  if (!raw || /^ERROR|^WARNING/i.test(raw) || raw.length > 200) return 'İndirme başarısız. Ayrıntıları Ayarlar’daki sistem günlüğünde görebilirsin.';
  return raw;
}
window.onAppEvent = ev => {
  switch(ev.type) {
    case 'saved':
      items.unshift(ev);
      items.length = Math.min(items.length, 50);
      renderFiles();
      break;
    case 'init_info':
    case 'folder_selected':
      folder = ev.path || ev.target_dir;
      $('open').title = folder;
      $('folder').textContent = folder;
      break;
    case 'pasted_text':
      if (!ev.text || !ev.text.trim()) return notice('Panoda bir bağlantı bulunamadı.',true);
      const link = ev.text.match(/https?:\/\/[^\s]+/i);
      $('url').value = link ? link[0] : ev.text.trim();
      changed();
      break;
    case 'progress':
      if (!busy) break;
      if (ev.file) $('stage').textContent = ev.file;
      if (ev.percent != null) {
        const n = Math.min(100, Math.max(0,ev.percent));
        $('fill').style.width = n + '%';
        $('percent').textContent = '%' + Math.floor(n);
        if ($('stage').textContent === 'Bağlanıyor…') $('stage').textContent = 'İndiriliyor…';
      }
      if (ev.speed) $('speed').textContent = ev.speed;
      if (ev.size) $('size').textContent = ev.size;
      if (ev.eta) $('eta').textContent = ev.eta + ' kaldı';
      break;
    case 'log': log(ev.text || ''); break;
    case 'status':
      busy = false;
      controls();
      if (ev.status === 'error') {
        log(ev.message || 'Hata');
        notice(message(ev.message),true);
      } else if (ev.status === 'completed') {
        notice('İndirme tamamlandı.');
      } else notice('İndirme iptal edildi.');
      break;
    case 'update_result':
      updating = false;
      controls();
      $('result').textContent = ev.success ? 'İndirme motoru güncel.' : 'Güncelleme başarısız.';
      if (ev.message) log(ev.message);
      if ($('overlay').hidden) notice($('result').textContent,!ev.success);
      break;
  }
};
let saved;
try { saved = Number(localStorage.getItem('kanarya-mode')); } catch (_) {}
mode([1,2,3].includes(saved) ? saved : defaultMode);
renderFiles();
controls();
post('get_init_info');
