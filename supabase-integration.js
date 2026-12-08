/* He & She A+ Salon — initial Supabase integration layer.
   Enables shared booking/franchise submissions and authenticated admin access.
   Services are now shared through Supabase too. */
(async function () {
  const $ = id => document.getElementById(id);
  const say = msg => {
    const toast = $('toast');
    if (toast) { toast.textContent = msg; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 3500); }
    else alert(msg);
  };
  if (!window.supabase || !window.HE_SHE_SUPABASE_URL || !window.HE_SHE_SUPABASE_PUBLISHABLE_KEY) {
    console.error('Supabase client/config missing'); return;
  }
  const client = window.supabase.createClient(window.HE_SHE_SUPABASE_URL, window.HE_SHE_SUPABASE_PUBLISHABLE_KEY);
  window.HE_SHE_DB = client;

  // Shared customer booking submission.
  const bookingForm = $('bookingForm');
  if (bookingForm) {
    bookingForm.onsubmit = async ev => {
      ev.preventDefault();
      const form = ev.currentTarget;
      const d = Object.fromEntries(new FormData(form).entries());
      const submit = form.querySelector('[type="submit"]');
      if (submit) { submit.disabled = true; submit.dataset.oldText = submit.textContent; submit.textContent = 'Sending…'; }
      try {
        const { error } = await client.from('bookings').insert({
          name: String(d.name || '').trim(), phone: String(d.phone || '').trim(),
          category: d.category || null, service: d.service || null,
          booking_date: d.date || null, booking_time: d.time || null,
          note: d.note || null, branch: d.branch || null
        });
        if (error) throw error;
        form.reset();
        say('Your booking request has been submitted. The salon will contact you to confirm.');
      } catch (err) {
        console.error(err); say('Booking could not be submitted. Please try again or contact the salon.');
      } finally {
        if (submit) { submit.disabled = false; submit.textContent = submit.dataset.oldText || 'Send appointment request'; }
      }
    };
    const note = document.querySelector('.bookingnote');
    if (note) note.textContent = 'Your request is sent securely to the salon booking system. Appointment confirmation is subject to salon availability.';
  }

  // Shared franchise enquiry submission.
  const franchiseForm = $('frForm');
  if (franchiseForm) {
    franchiseForm.onsubmit = async ev => {
      ev.preventDefault();
      const form = ev.currentTarget, d = Object.fromEntries(new FormData(form).entries());
      const button = form.querySelector('[type="submit"]');
      if (button) { button.disabled = true; button.textContent = 'Sending…'; }
      try {
        const { error } = await client.from('franchise_enquiries').insert({
          name: String(d.name || '').trim(), phone: String(d.phone || '').trim(),
          email: d.email || null, location: d.location || null, message: d.message || null
        });
        if (error) throw error;
        form.reset(); if ($('frFormStatus')) $('frFormStatus').textContent = 'Thank you. Your franchise enquiry has been submitted.';
      } catch (err) {
        console.error(err); if ($('frFormStatus')) $('frFormStatus').textContent = 'We could not submit your enquiry. Please try again or contact the salon.';
      } finally { if (button) { button.disabled = false; button.textContent = 'Send franchise enquiry'; } }
    };
  }


  // ---- Shared services (Supabase table: services) ----
  const hasPageServices = () => typeof services !== 'undefined' && Array.isArray(services);
  const refreshServiceViews = () => {
    if (typeof renderServices === 'function') renderServices();
    const dash = $('dashboard');
    if (dash && dash.style.display === 'block' && typeof renderAdminServices === 'function') renderAdminServices();
  };
  const toRow = x => ({ name: x.name, category: x.category, price: Number(x.price) || 0,
    description: x.desc || null, image_url: x.img || null });
  async function loadServices(seedIfEmpty) {
    if (!hasPageServices()) return;
    const { data, error } = await client.from('services').select('*').order('created_at', { ascending: true });
    if (error) { console.error('Could not load services', error); return; }
    if (!data.length) {
      // Empty table: keep the starter list on screen; admin sign-in copies it to Supabase once.
      if (seedIfEmpty && services.length) {
        const { error: seedErr } = await client.from('services').insert(services.map(toRow));
        if (seedErr) { console.error(seedErr); return; }
        return loadServices(false);
      }
      return;
    }
    services.length = 0;
    data.forEach(r => services.push({ id: r.id, name: r.name, category: r.category, price: r.price,
      desc: r.description || '', img: r.image_url || '' }));
    refreshServiceViews();
  }
  window.HE_SHE_loadServices = loadServices;
  const saveFailed = err => { console.error(err); say('Could not save. Please sign in again as administrator.'); };

  window.editService = async (i, k, v) => {
    const x = services[i]; if (!x) return;
    x[k] = k === 'price' ? Number(v) : v;
    if (!x.id) return say('Please sign in again so services can sync.');
    const { error } = await client.from('services').update(toRow(x)).eq('id', x.id);
    if (error) return saveFailed(error);
    refreshServiceViews(); say('Service updated');
  };
  window.uploadServiceImage = async (i, file) => {
    const x = services[i]; if (!file || !x) return;
    try { x.img = await compressImage(file); } catch (e) { return say('Could not read that image'); }
    const { error } = await client.from('services').update({ image_url: x.img }).eq('id', x.id);
    if (error) return saveFailed(error);
    refreshServiceViews(); say('Service photo uploaded');
  };
  window.deleteService = async i => {
    const x = services[i]; if (!x || !confirm('Delete this service?')) return;
    const { error } = await client.from('services').delete().eq('id', x.id);
    if (error) return saveFailed(error);
    await loadServices(false); say('Service deleted');
  };
  const addBtn = $('addService');
  if (addBtn) addBtn.onclick = async () => {
    const name = $('newName').value.trim(), price = Number($('newPrice').value);
    if (!name || !price) return say('Enter a service name and price');
    const pending = typeof pendingNewImg !== 'undefined' ? pendingNewImg : '';
    const row = { name, category: $('newCategory').value, price,
      description: $('newDesc').value.trim() || 'Professional salon service.',
      image_url: pending || $('newImg').value.trim() || null };
    addBtn.disabled = true;
    const { error } = await client.from('services').insert(row);
    addBtn.disabled = false;
    if (error) return saveFailed(error);
    if (typeof pendingNewImg !== 'undefined') pendingNewImg = '';
    ['newName','newPrice','newDesc','newImg','newImgFile'].forEach(id => { if ($(id)) $(id).value = ''; });
    await loadServices(false); say('Service added — now visible to everyone');
  };
  loadServices(false);

  // Fill the dashboard tabs the old demo login used to fill.
  const openDashboardExtras = async () => {
    ['fillDetails','photoEditor','heroEditor'].forEach(f => { if (typeof window[f] === 'function') window[f](); });
    if (typeof renderAdminServices === 'function') renderAdminServices();
    await loadServices(true);
  };

  // Replace the old public demo credential check with Supabase Auth + admin allow-list.
  const loginBtn = $('loginBtn');
  if (loginBtn) {
    const loginView = $('loginView'), dashboard = $('dashboard');
    const username = $('username'), password = $('password');
    if (username) { username.type = 'email'; username.placeholder = 'Administrator email'; username.removeAttribute('autocomplete'); }
    if (password) password.autocomplete = 'current-password';
    const demoNotice = loginView && loginView.querySelector('.notice');
    if (demoNotice) demoNotice.textContent = 'Sign in using the administrator email and password created in Supabase Authentication.';
    const demoLine = loginView && loginView.querySelector('p.sub:last-child');
    if (demoLine) demoLine.textContent = 'Authorised salon administrator access only.';
    loginBtn.onclick = async () => {
      const email = (username && username.value || '').trim();
      const pass = password && password.value || '';
      if (!email || !pass) { say('Enter your administrator email and password.'); return; }
      loginBtn.disabled = true; loginBtn.textContent = 'Signing in…';
      try {
        const { data, error } = await client.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
        const { data: allowed, error: checkError } = await client.rpc('is_salon_admin');
        if (checkError || allowed !== true) {
          await client.auth.signOut(); throw new Error('This account is not authorised as a salon administrator.');
        }
        if (loginView) loginView.style.display = 'none';
        if (dashboard) dashboard.style.display = 'block';
        const subtitle = dashboard && dashboard.querySelector('.sub');
        if (subtitle) subtitle.textContent = 'Signed in securely. Services and bookings are shared through Supabase.';
        await openDashboardExtras();
        await loadBookings();
      } catch (err) { console.error(err); say(err.message || 'Sign-in failed. Check your email and password.'); }
      finally { loginBtn.disabled = false; loginBtn.textContent = 'Sign in'; }
    };
    const logout = $('logout');
    if (logout) logout.onclick = async () => {
      await client.auth.signOut(); if (dashboard) dashboard.style.display = 'none'; if (loginView) loginView.style.display = 'block'; if (password) password.value = '';
    };
    async function loadBookings() {
      const target = $('adminBookings'); if (!target) return;
      target.textContent = 'Loading bookings…';
      const { data, error } = await client.from('bookings').select('*').order('created_at', { ascending: false });
      if (error) { target.textContent = 'Could not load bookings. Please sign in again.'; console.error(error); return; }
      if (!data.length) { target.textContent = 'No bookings yet.'; return; }
      const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      target.innerHTML = `<div style="overflow:auto"><table class="booktable"><thead><tr><th>Customer</th><th>Service</th><th>Branch</th><th>Date / time</th><th>Note</th><th>Status</th></tr></thead><tbody>${data.map(b => `<tr><td>${esc(b.name)}<br>${esc(b.phone)}</td><td>${esc(b.category)}<br>${esc(b.service)}</td><td>${esc(b.branch)}</td><td>${esc(b.booking_date)}<br>${esc(b.booking_time)}</td><td>${esc(b.note)}</td><td>${esc(b.status)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    // Existing tab navigation can call this after admin opens the bookings tab.
    document.querySelectorAll('[data-tab="bookingsTab"]').forEach(btn => btn.addEventListener('click', loadBookings));
    client.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const { data: allowed } = await client.rpc('is_salon_admin');
      if (allowed === true && dashboard && loginView) {
        loginView.style.display = 'none'; dashboard.style.display = 'block'; await openDashboardExtras(); await loadBookings();
      } else await client.auth.signOut();
    });
  }
})();
