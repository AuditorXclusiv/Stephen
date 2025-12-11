/* Place your JavaScript in this file *//* Place your JavaScript in this file */document.addEventListener('DOMContentLoaded', () => {
  const intl = new Intl.NumberFormat('en-US');
  const dobHint = document.getElementById('dobHint');
  const today = new Date();
  const min = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
  const max = today;
  dobHint.textContent = `(Allowed: ${toMDY(min)} – ${toMDY(max)})`;

  // Phone auto-format
  document.getElementById('phone').addEventListener('input', e => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
    if (digits.length >= 6) {
      e.target.value = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    } else if (digits.length >= 3) {
      e.target.value = `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    } else {
      e.target.value = digits;
    }
  });

  // Lowercase user ID
  document.getElementById('userId').addEventListener('blur', e => {
    e.target.value = e.target.value.toLowerCase();
  });

  // Review button
  document.getElementById('reviewBtn').addEventListener('click', () => {
    const f = document.getElementById('patientForm');
    if (!f.reportValidity()) return;

    const review = document.getElementById('review');
    const data = new FormData(f);
    const zip = data.get('zip').replace(/\D/g, '').slice(0, 5);
    const dobOK = validateDOB(data.get('dob'));
    const pwErrs = passwordErrors(data.get('userId'), data.get('password'), data.get('confirm'));

    const pass = () => `<span class="badge pass">PASS</span>`;
    const fail = m => `<span class="badge fail">${m}</span>`;

    const hx = [...document.querySelectorAll('input[name="hx"]:checked')].map(x => x.value).join(', ') || 'None';
    const html = `
      <h3>PLEASE REVIEW THIS INFORMATION</h3>
      <div><strong>Name:</strong> ${data.get('fname')} ${data.get('mi')} ${data.get('lname')} ${pass()}</div>
      <div><strong>DOB:</strong> ${data.get('dob')} ${dobOK ? pass() : fail('Date out of range')}</div>
      <div><strong>Email:</strong> ${data.get('email')} ${pass()}</div>
      <div><strong>Phone:</strong> ${data.get('phone')} ${pass()}</div>
      <div><strong>Address:</strong><br>${data.get('addr1')}<br>${data.get('addr2')}<br>${data.get('city')}, ${data.get('state')} ${zip}
        ${zip.length === 5 ? pass() : fail('Invalid ZIP')}</div>
      <div><strong>Medical History:</strong> ${hx}</div>
      <div><strong>Vaccinated?</strong> ${data.get('vaccinated') || ''}</div>
      <div><strong>Insurance?</strong> ${data.get('insurance') || ''}</div>
      <div><strong>Desired Salary:</strong> $${intl.format(data.get('salary'))}/year</div>
      <div><strong>Symptoms:</strong><br>${escapeHTML(data.get('symptoms'))}</div>
      <div><strong>User ID:</strong> ${data.get('userId')} ${pass()}<br>
           <strong>Password:</strong> (hidden) ${pwErrs.length ? fail(pwErrs.join('; ')) : pass()}</div>
      <div style="margin-top:10px;">
        <button class="btn primary" id="finalSubmit">SUBMIT</button>
        <button class="btn ghost" id="closeReview">Close</button>
      </div>
    `;

    review.innerHTML = html;
    review.style.display = 'block';

    document.getElementById('closeReview').onclick = () => { review.style.display = 'none'; };
    document.getElementById('finalSubmit').onclick = () => {
      if (!dobOK || pwErrs.length) {
        alert('Fix the highlighted issues before submitting.');
        return;
      }
      f.requestSubmit();
    };
  });

  // Validation helpers
  function passwordErrors(uid, pw, cf) {
    const e = [];
    if (pw !== cf) e.push('Passwords do not match');
    if (/"/.test(pw)) e.push('No double quotes allowed');
    if (pw.toLowerCase().includes(uid.toLowerCase())) e.push('Password cannot contain User ID');
    return e;
  }

  function validateDOB(mdy) {
    const m = mdy.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (!m) return false;
    const d = new Date(+m[3], +m[1] - 1, +m[2]);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const min = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
    return d >= min && d <= today;
  }

  function toMDY(d) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${m}/${day}/${d.getFullYear()}`;
  }

  function escapeHTML(s) {
    return (s || '').replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
// Number formatter available to all handlers
const intl = new Intl.NumberFormat('en-US');

function toMDY(d){
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${m}/${day}/${d.getFullYear()}`;
}

function setDobHint(){
  const dobHint = document.getElementById('dobHint');
  if(!dobHint) return;
  const today = new Date();
  const min = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
  const max = today;
  dobHint.textContent = `(Allowed: ${toMDY(min)} – ${toMDY(max)})`;
}

function passwordErrors(uid, pw, cf){
  const errs = [];
  if(pw !== cf) errs.push('ERROR: Passwords do not match');
  if(/"/.test(pw)) errs.push('ERROR: Password must not contain double quotes (")');
  if(uid && pw.toLowerCase().includes(uid.toLowerCase()))
    errs.push('ERROR: Password cannot contain your User ID');
  return errs;
}

function validateDOB(mdy){
  const m = mdy.match(/(\d{2})\/(\d{2})\/(\d{4})/); if(!m) return false;
  const d = new Date(+m[3], +m[1]-1, +m[2]);
  const today = new Date(); today.setHours(0,0,0,0);
  const min = new Date(today.getFullYear()-120, today.getMonth(), today.getDate());
  return d >= min && d <= today;
}

function escapeHTML(s){
  return (s||'').replace(/[&<>"']/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

document.addEventListener('DOMContentLoaded', () => {
  // DOB hint
  setDobHint();

  // Phone auto-format
  const phoneEl = document.getElementById('phone');
  if (phoneEl){
    phoneEl.addEventListener('input', (e)=>{
      const digits = e.target.value.replace(/\D/g,'').slice(0,10);
      if(digits.length >= 6){
        e.target.value = `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`;
      }else if(digits.length >= 3){
        e.target.value = `(${digits.slice(0,3)}) ${digits.slice(3)}`;
      }else{
        e.target.value = digits;
      }
    });
  }

  // User ID -> lowercase on blur
  const userId = document.getElementById('userId');
  if (userId){
    userId.addEventListener('blur', (e)=>{
      e.target.value = e.target.value.toLowerCase();
    });
  }

  // MI auto-uppercase (moved from inline oninput)
  const mi = document.getElementById('mi');
  if (mi){
    mi.addEventListener('input', (e)=>{
      e.target.value = e.target.value.toUpperCase().slice(0,1);
    });
  }

  // Salary slider live output (moved from inline oninput)
  const salary = document.getElementById('salary');
  const salaryOut = document.getElementById('salaryOut');
  if (salary && salaryOut){
    const updateSalary = () => salaryOut.textContent = intl.format(salary.value);
    salary.addEventListener('input', updateSalary);
    updateSalary();
  }

  // Review button -> build review panel
  const reviewBtn = document.getElementById('reviewBtn');
  if (reviewBtn){
    reviewBtn.addEventListener('click', ()=>{
      const f = document.getElementById('patientForm');
      const get = id => (document.getElementById(id)?.value || '').trim();
      if(!f.reportValidity()) return;

      const dobStr = get('dob');
      const dobOK = validateDOB(dobStr);

      const zip = get('zip');
      const zip5 = zip.replace(/\D/g,'').slice(0,5);

      const hx = [...document.querySelectorAll('input[name="hx"]:checked')].map(x=>x.value).join(', ') || 'None';

      const vaccinated = (document.querySelector('input[name="vaccinated"]:checked')||{}).value || '';
      const insurance = (document.querySelector('input[name="insurance"]:checked')||{}).value || '';

      const uid = get('userId').toLowerCase();
      const pw = get('password');
      const cf = get('confirm');
      const pwErrs = passwordErrors(uid, pw, cf);

      const pass = () => `<span class="badge pass">PASS</span>`;
      const fail = (s) => `<span class="badge fail">${s}</span>`;

      const html = `
        <h3>PLEASE REVIEW THIS INFORMATION</h3>
        <div><strong>First, MI, Last</strong> — ${escapeHTML(get('fname'))} ${escapeHTML(get('mi'))} ${escapeHTML(get('lname'))} ${pass()}</div>
        <div><strong>Date of Birth</strong> — ${escapeHTML(dobStr)} ${dobOK ? pass() : fail('ERROR: Date out of allowed range')}</div>
        <div><strong>Email</strong> — ${escapeHTML(get('email'))} ${pass()}</div>
        <div><strong>Phone</strong> — ${escapeHTML(get('phone'))} ${pass()}</div>

        <div style="margin-top:8px"><strong>Address</strong><br>
          ${escapeHTML(get('addr1'))}<br>
          ${escapeHTML(get('addr2'))}<br>
          ${escapeHTML(get('city'))}, ${escapeHTML(get('state'))} ${escapeHTML(zip5)}
          ${zip5.length===5 ? pass() : fail('ERROR: Missing/invalid ZIP')}
        </div>

        <div style="margin-top:8px"><strong>REQUESTED INFO</strong><br>
          Medical History: ${escapeHTML(hx)}<br>
          Vaccinated? ${escapeHTML(vaccinated)}<br>
          Insurance? ${escapeHTML(insurance)}<br>
          Desired Salary: $${intl.format(document.getElementById('salary').value)}/year
        </div>

        <div style="margin-top:8px">
          <strong>Symptoms</strong><br>
          <pre style="white-space:pre-wrap;margin:0">${escapeHTML(document.getElementById('symptoms').value)}</pre>
        </div>

        <div style="margin-top:8px">
          <strong>User ID</strong> — ${escapeHTML(uid)} ${pass()}<br>
          <strong>Password</strong> — (hidden)
          ${pwErrs.length ? ' ' + fail(pwErrs.join('; ')) : ' ' + pass()}
        </div>

        <div class="actions" style="margin-top:10px">
          <button type="button" class="btn primary" id="finalSubmit">SUBMIT</button>
          <button type="button" class="btn ghost" id="closeReview">Close Review</button>
        </div>
      `;

      const panel = document.getElementById('review');
      panel.innerHTML = html;
      panel.style.display = 'block';

      document.getElementById('closeReview').onclick = ()=>{ panel.style.display='none'; };
      document.getElementById('finalSubmit').onclick = ()=>{
        if(!dobOK || pwErrs.length){ alert('Please fix the errors shown in the review.'); return; }
        f.requestSubmit();
      };
    });
  }

  // Form submit guard
  const form = document.getElementById('patientForm');
  if (form){
    form.addEventListener('submit', (e)=>{
      const uid = document.getElementById('userId').value.trim().toLowerCase();
      const pw = document.getElementById('password').value;
      const cf = document.getElementById('confirm').value;
      const dobOK = validateDOB(document.getElementById('dob').value.trim());
      const pwErrs = passwordErrors(uid, pw, cf);
      if(!e.target.reportValidity() || !dobOK || pwErrs.length){
        e.preventDefault();
        alert(['Please correct the following:',
          (!dobOK?'• DOB out of allowed range':''),
          (pwErrs[0]?'• '+pwErrs.join('\n• '):'')
        ].filter(Boolean).join('\n'));
      }
    });
  }

  // Footer CONTACT US button (moved from inline onclick)
  const contactBtn = document.querySelector('#bottom .btn.primary');
  if (contactBtn){
    contactBtn.addEventListener('click', ()=>{ location.href='thankyou.html'; });
  }

  // Optional: dynamic date
  const dyn = document.getElementById('dynamicDate');
  if (dyn) dyn.textContent = new Date().toLocaleString();
});
