/* ==========================================================================
   LIFEPULSE - MINIMAL & FUNCTIONAL CLIENT LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  let requestsData = [];
  let donorsData = [];
  let hospitalsData = [];

  // Initialize Lucide Icons
  if (window.lucide) window.lucide.createIcons();

  // Navigation Tab Switching
  const tabs = document.querySelectorAll('.nav-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      const targetPane = document.getElementById(`tab-${tab.dataset.tab}`);
      if (targetPane) targetPane.classList.add('active');
    });
  });

  // Modal Handlers
  const modalDonor = document.getElementById('modal-donor');
  const modalSos = document.getElementById('modal-sos');

  document.getElementById('btn-open-donor-modal').onclick = () => modalDonor.classList.remove('hidden');
  document.getElementById('close-donor-modal').onclick = () => modalDonor.classList.add('hidden');
  document.getElementById('cancel-donor').onclick = () => modalDonor.classList.add('hidden');

  document.getElementById('btn-open-sos-modal').onclick = () => modalSos.classList.remove('hidden');
  document.getElementById('close-sos-modal').onclick = () => modalSos.classList.add('hidden');
  document.getElementById('cancel-sos').onclick = () => modalSos.classList.add('hidden');

  // Fetch Data from Server
  async function loadData() {
    try {
      const [rRes, dRes, hRes] = await Promise.all([
        fetch('/api/requests'),
        fetch('/api/donors'),
        fetch('/api/hospitals')
      ]);

      if (rRes.ok) requestsData = await rRes.json();
      if (dRes.ok) donorsData = await dRes.json();
      if (hRes.ok) hospitalsData = await hRes.json();

      renderAll();
    } catch (err) {
      console.warn('Backend server offline or unreachable.');
    }
  }

  function renderAll() {
    renderRequests();
    renderDonors();
    renderHospitals();

    const sosBadge = document.getElementById('sos-badge');
    if (sosBadge) {
      const activeCount = requestsData.filter(r => (r.units_fulfilled || 0) < (r.units_needed || 1)).length;
      sosBadge.textContent = activeCount;
    }

    if (window.lucide) window.lucide.createIcons();
  }

  // 1. Render Emergency SOS Requests
  function renderRequests() {
    const list = document.getElementById('requests-list');
    if (!list) return;

    if (requestsData.length === 0) {
      list.innerHTML = `<div class="card"><p>No active emergency requests.</p></div>`;
      return;
    }

    list.innerHTML = requestsData.map(req => {
      const fulfilled = req.units_fulfilled || 0;
      const needed = req.units_needed || 1;
      const isDone = fulfilled >= needed;

      return `
        <div class="card">
          <div>
            <div class="card-header">
              <div>
                <span class="tag-urgency tag-${(req.urgency || 'critical').toLowerCase()}">${req.urgency || 'CRITICAL'}</span>
                <h3 style="margin-top:0.4rem;">${req.patient_name}</h3>
              </div>
              <div class="blood-type">${req.blood_group}</div>
            </div>
            <div class="card-body">
              <p>📍 <strong>${req.hospital_name}</strong> (${req.city})</p>
              <p>📞 Contact: ${req.phone}</p>
              <p>Units Needed: <strong style="color:#EF4444;">${fulfilled} / ${needed}</strong></p>
              ${req.notes ? `<p style="font-size:0.82rem; color:#64748B;">"${req.notes}"</p>` : ''}
            </div>
          </div>
          <div class="card-footer">
            ${isDone ? `
              <button class="btn btn-gray" style="width:100%; justify-content:center;" disabled>✓ Fulfilled</button>
            ` : `
              <button class="btn btn-red btn-fulfill-sos" data-id="${req.id}" style="width:100%; justify-content:center;">
                🩸 Donate & Fulfill Request
              </button>
            `}
          </div>
        </div>
      `;
    }).join('');

    document.querySelectorAll('.btn-fulfill-sos').forEach(btn => {
      btn.onclick = async () => {
        const id = btn.dataset.id;
        await fetch(`/api/requests/${id}/fulfill`, { method: 'POST' });
        await loadData();
        alert('❤️ Thank you! Emergency SOS request fulfilled successfully.');
      };
    });
  }

  // 2. Render Registered Donors
  function renderDonors() {
    const list = document.getElementById('donors-list');
    if (!list) return;

    if (donorsData.length === 0) {
      list.innerHTML = `<div class="card"><p>No registered donors yet.</p></div>`;
      return;
    }

    list.innerHTML = donorsData.map(d => `
      <div class="card">
        <div>
          <div class="card-header">
            <div>
              <h3>${d.first_name} ${d.last_name || ''}</h3>
              <p style="font-size:0.8rem; color:#10B981; font-weight:600; margin-top:2px;">✓ Verified Volunteer</p>
            </div>
            <div class="blood-type green">${d.blood_group}</div>
          </div>
          <div class="card-body">
            <p>📍 City: <strong>${d.city}</strong></p>
            <p>🟢 Status: <strong>${d.availability || 'Available'}</strong></p>
          </div>
        </div>
        <div class="card-footer">
          <button class="btn btn-emerald" style="width:100%; justify-content:center;" onclick="alert('Contact Request sent to volunteer donor.')">
            📩 Contact Donor
          </button>
        </div>
      </div>
    `).join('');
  }

  // 3. Render Hospital Inventories
  function renderHospitals() {
    const list = document.getElementById('hospitals-list');
    if (!list) return;

    list.innerHTML = hospitalsData.map(h => {
      const stock = h.stock || {};
      const types = ['O-', 'O+', 'A+', 'B+', 'AB+'];
      const stockBoxes = types.map(t => `
        <div class="stock-box">
          <div class="lbl">${t}</div>
          <div class="val">${stock[t] || 0}</div>
        </div>
      `).join('');

      return `
        <div class="card">
          <div>
            <h3>🏥 ${h.name}</h3>
            <p style="font-size:0.85rem; color:#94A3B8; margin:0.3rem 0;">📍 ${h.address}</p>
            <p style="font-size:0.82rem; color:#38BDF8;">📞 ${h.phone}</p>
            <div class="stock-row">${stockBoxes}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  // Form Submissions
  const formDonor = document.getElementById('form-donor');
  if (formDonor) {
    formDonor.onsubmit = async (e) => {
      e.preventDefault();
      const payload = {
        first_name: document.getElementById('donor-first-name').value,
        last_name: document.getElementById('donor-last-name').value,
        blood_group: document.getElementById('donor-blood-group').value,
        city: document.getElementById('donor-city').value,
        phone: document.getElementById('donor-phone').value,
        email: document.getElementById('donor-email').value
      };

      const res = await fetch('/api/donors', { method: 'POST', body: JSON.stringify(payload) });
      const data = await res.json();
      if (data.success) {
        modalDonor.classList.add('hidden');
        formDonor.reset();
        await loadData();
        alert('🎉 Registration Successful! Thank you for joining LifePulse.');
      } else {
        alert(`Error: ${data.error || 'Failed to register.'}`);
      }
    };
  }

  const formSos = document.getElementById('form-sos');
  if (formSos) {
    formSos.onsubmit = async (e) => {
      e.preventDefault();
      const payload = {
        patient_name: document.getElementById('sos-patient-name').value,
        blood_group: document.getElementById('sos-blood-group').value,
        units_needed: parseInt(document.getElementById('sos-units').value, 10),
        urgency: document.getElementById('sos-urgency').value,
        hospital_name: document.getElementById('sos-hospital').value,
        city: document.getElementById('sos-city').value,
        phone: document.getElementById('sos-phone').value,
        notes: document.getElementById('sos-notes').value
      };

      const res = await fetch('/api/requests', { method: 'POST', body: JSON.stringify(payload) });
      const data = await res.json();
      if (data.success) {
        modalSos.classList.add('hidden');
        formSos.reset();
        await loadData();
        alert('🚨 Emergency SOS Alert Broadcasted!');
      }
    };
  }

  // Initial Load & 4-second Polling
  loadData();
  setInterval(loadData, 4000);
});
