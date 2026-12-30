(() => {
  const dialog = document.createElement('dialog');
  dialog.className = 'account-dialog';
  dialog.innerHTML = `<h2 id="accountTitle">Akun SimuBiz</h2>
    <p id="accountInfo"></p>
    <form id="accountForm">
      <label id="nameLabel">Nama akun<input id="accountName" required autocomplete="name" placeholder="Nama kamu"></label>
      <label id="emailLabel">Email<input id="accountEmail" type="email" required autocomplete="email" placeholder="nama@example.com"></label>
      <div class="account-actions">
        <button class="btn-primary" id="accountSubmit" type="submit">Login demo</button>
        <button class="btn-secondary" id="accountLogout" type="button">Logout</button>
        <button class="btn-secondary" id="accountClose" type="button">Tutup</button>
      </div>
    </form>`;
  dialog.setAttribute('aria-labelledby', 'accountTitle');
  document.body.append(dialog);
  const byId = id => document.getElementById(id);
  let account = null;
  function theme(value) {
    document.body.dataset.theme = value;
    const button = byId('themeToggle');
    if (button) {
      button.textContent = value === 'dark' ? '☀ Terang' : '☾ Gelap';
      button.setAttribute('aria-label', value === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap');
    }
    localStorage.setItem('simubiz-theme', value);
  }
  const themeButton = document.createElement('button');
  themeButton.id = 'themeToggle';
  themeButton.type = 'button';
  themeButton.className = 'btn-secondary theme-toggle';
  themeButton.onclick = () => theme(document.body.dataset.theme === 'dark' ? 'light' : 'dark');
  byId('navRight').before(themeButton);
  theme(localStorage.getItem('simubiz-theme') === 'dark' ? 'dark' : 'light');
  function openAccount() {
    const signed = state.loggedIn;
    byId('accountInfo').textContent = signed
      ? (account?.name || 'Pengguna demo') + ' · ' + (account?.email || 'Akun prototipe')
      : 'Masuk dengan akun demo untuk membuat proyek.';
    byId('nameLabel').hidden = signed;
    byId('emailLabel').hidden = signed;
    byId('accountName').required = !signed;
    byId('accountEmail').required = !signed;
    byId('accountSubmit').hidden = signed;
    byId('accountLogout').hidden = !signed;
    dialog.showModal();
  }
  window.toggleAuth = openAccount;
  byId('accountForm').onsubmit = e => {
    e.preventDefault();
    account = { name: byId('accountName').value.trim(), email: byId('accountEmail').value.trim() };
    state.loggedIn = true;
    renderAuthUI();
    dialog.close();
  };
  byId('accountLogout').onclick = () => {
    state.loggedIn = false;
    renderAuthUI();
    dialog.close();
    go('landing');
  };
  byId('accountClose').onclick = () => dialog.close();
  const originalGo = window.go;
  window.go = function(view) {
    if (view !== 'landing' && !state.loggedIn) {
      openAccount();
      return;
    }
    return originalGo(view);
  };
  document.addEventListener('click', e => {
    if (e.target.closest('.avatar-btn')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openAccount();
    }
  }, true);
})();
