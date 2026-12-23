// Temporary staff-only editor for the Info Board. Added/removed by scripts/info-edit.sh
(function () {
  var URL_ = 'https://tcaqgmgbdekonvfihfdn.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRjYXFnbWdiZGVrb252ZmloZmRuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3OTgxMjEsImV4cCI6MjExMzM3NDEyMX0.lRGN8cXwH0cAAg9TVu96jCWVCHk4oXb93pgGniow-P4';
  var token = null;
  var parts = location.pathname.replace(/\/+$/, '').split('/');
  var page = parts[parts.length - 1] === 'info' ? 'index' : parts[parts.length - 1];
  var main = document.querySelector('main');
  var targets = function () { return Array.prototype.slice.call(main.children).filter(function (e) { return !e.matches('.note,.back,#ed-bar,#ed-form'); }); };

  var bar = document.createElement('div');
  bar.id = 'ed-bar';
  bar.style.cssText = 'position:fixed;top:10px;right:12px;z-index:9;display:flex;gap:8px;align-items:center;font:14px system-ui';
  document.body.appendChild(bar);

  function btn(label, fn, bg) {
    var b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'padding:8px 14px;border:0;border-radius:4px;font-weight:700;cursor:pointer;background:' + (bg || '#F4F2EC') + ';color:#1B1F23';
    b.onclick = fn;
    return b;
  }
  function say(t) { var s = document.getElementById('ed-msg'); if (!s) { s = document.createElement('span'); s.id = 'ed-msg'; s.style.cssText = 'background:#fff;padding:6px 10px;border-radius:4px;color:#1B1F23'; bar.insertBefore(s, bar.firstChild); } s.textContent = t; }
  function showEdit() { bar.innerHTML = ''; bar.appendChild(btn('Edit', startEdit)); }

  function startEdit() {
    if (!token) return signIn();
    targets().forEach(function (e) { e.contentEditable = 'true'; e.style.outline = '1px dashed #b9b5a8'; e.style.padding = '4px'; });
    bar.innerHTML = '';
    bar.appendChild(btn('Save', save, '#9be29b'));
    bar.appendChild(btn('Cancel', function () { location.reload(); }));
    say('Editing. Type changes, then Save.');
  }

  function signIn() {
    var f = document.createElement('form');
    f.id = 'ed-form';
    f.style.cssText = 'position:fixed;top:56px;right:12px;z-index:9;background:#fff;color:#1B1F23;padding:14px;border:1px solid #b9b5a8;border-radius:6px;display:grid;gap:8px;font:14px system-ui;width:260px';
    f.innerHTML = '<b>Staff sign-in</b><input name="e" type="email" placeholder="Email" required><input name="p" type="password" placeholder="Password" required><button>Sign in</button><span id="ed-err" style="color:#b00020"></span>';
    document.body.appendChild(f);
    f.onsubmit = function (ev) {
      ev.preventDefault();
      fetch(URL_ + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.e.value, password: f.p.value }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.access_token) throw new Error('Wrong email or password');
          return fetch(URL_ + '/rest/v1/rpc/is_staff', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + j.access_token, 'Content-Type': 'application/json' }, body: '{}' })
            .then(function (r) { return r.json(); })
            .then(function (ok) { if (ok !== true) throw new Error('This account is not staff'); token = j.access_token; f.remove(); startEdit(); });
        })
        .catch(function (e) { document.getElementById('ed-err').textContent = e.message; });
    };
  }

  function save() {
    var text = targets().map(function (e) { return e.innerText.trim(); }).filter(Boolean).join('\n\n');
    fetch(URL_ + '/rest/v1/info_drafts', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ page: page, body: text }) })
      .then(function (r) { if (!r.ok) throw new Error('Save failed (' + r.status + ')'); targets().forEach(function (e) { e.contentEditable = 'false'; e.style.outline = ''; }); bar.innerHTML = ''; bar.appendChild(btn('Edit again', startEdit)); say('Saved. Tell Claude to publish it.'); })
      .catch(function (e) { say(e.message); });
  }
  showEdit();
})();
