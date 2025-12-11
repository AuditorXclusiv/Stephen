// Intl formatter for salary
const intl = new Intl.NumberFormat('en-US');

// Safe element getter
const $ = (id) => document.getElementById(id);

// Add/remove invalid visuals + messages
function markInvalid(el, condition, message = "") {
  if (!el) return;
  el.setCustomValidity(condition ? message : "");
  el.classList.toggle("is-invalid", !!condition);
}

// Escape helper
function escapeHTML(s){
  return (s||'').replace(/[&<>"']/g,c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

// DOB utilities
function setDobHint(){
  const dobHint = $("dobHint");
  if(!dobHint) return;
  const today = new Date();
  const min = new Date(today.getFullYear() - 120, today.getMonth(), today.getDate());
  const max = today;
  dobHint.textContent = `(Allowed: ${toMDY(min)} – ${toMDY(max)})`;
  function toMDY(d){
    const m = String(d.getMonth()+1).padStart(2,'0');
    const day = String(d.getDate()).padStart(2,'0');
    return `${m}/${day}/${d.getFullYear()}`;
  }
}

function validateDOB(mdy){
  const m = (mdy||"").match(/(\d{2})\/(\d{2})\/(\d{4})/); if(!m) return false;
  const d = new Date(+m[3], +m[1]-1, +m[2]);
  const today = new Date(); today.setHours(0,0,0,0);
  const min = new Date(today.getFullYear()-120, today.getMonth(), today.getDate());
  return d >= min && d <= today;
}

document.addEventListener('DOMContentLoaded', ()=>{
  // Dynamic date
  const elDate = $("dynamicDate");
  if (elDate) elDate.textContent = new Date().toLocaleString();

  // Initialize DOB hint
  setDobHint();

  // Phone mask
  const phone = $("phone");
  if (phone){
    phone.addEventListener('input', (e)=>{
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

  // userId normalization
  const userId = $("userId");
  if (userId){
    userId.addEventListener('blur', (e)=>{
      e.target.value = e.target.value.toLowerCase();
    });
  }

  // Salary live output
  const salary = $("salary");
  const salaryOut = $("salaryOut");
  if (salary && salaryOut){
    const updateSalary = () => (salaryOut.textContent = intl.format(salary.value));
    salary.addEventListener('input', updateSalary);
    updateSalary();
  }

  // Live validity: DOB + password/confirm pairing
  const dob = $("dob");
  if (dob){
    const dobCheck = () => {
      const ok = validateDOB(dob.value.trim());
      markInvalid(dob, !ok, "DOB is out of allowed range.");
    };
    dob.addEventListener('blur', dobCheck);
    dob.addEventListener('input', () => markInvalid(dob, false));
  }

  const pw = $("password");
  const cf = $("confirm");
  const pwPairCheck = () => {
    if (!pw || !cf) return;
    const mismatch = pw.value !== cf.value;
    const hasQuote = /"/.test(pw.value);
    const uid = (userId && userId.value) ? userId.value.toLowerCase() : "";
    const containsUID = uid && pw.value.toLowerCase().includes(uid);

    // build one composite message if needed
    const messages = [];
    if (mismatch) messages.push("Passwords do not match");
    if (hasQuote) messages.push('Password must not contain double quotes (")');
    if (containsUID) messages.push("Password cannot contain your User ID");

    const msg = messages.join("; ");
    markInvalid(pw, !!msg, msg);
    markInvalid(cf, mismatch, "Passwords do not match");
  };
  if (pw && cf){
    pw.addEventListener('input', pwPairCheck);
    cf.addEventListener('input', pwPairCheck);
    if (userId) userId.addEventListener('input', pwPairCheck);
  }

  // Review button behavior
  const reviewBtn = $("reviewBtn");
  if (reviewBtn){
    reviewBtn.addEventListener('click', ()=>{
      const f = $("patientForm");
      if(!f) return;

      // Ensure built-in validations run first
      if(!f.reportValidity()) return;

      const get = id => ($(id)?.value || "").trim();

      const dobStr = get('dob');
      const dobOK = validateDOB(dobStr);

      const zip = get('zip');
      const zip5 = zip.replace(/\D/g,'').slice(0,5);

      const hx = [...document.querySelectorAll('input[name="hx"]:checked')]
        .map(x=>x.value).join(', ') || 'None';

      const vaccinated = (document.querySelector('input[name="vaccinated"]:checked')||{}).value || '';
      const insurance = (document.querySelector('input[name="insurance"]:checked')||{}).value || '';

      const uid = get('userId').toLowerCase();
      const pwVal = get('password');
      const cfVal = get('confirm');

      // recompute pw pair errors (mirrors live check)
      const pwMsgs = [];
      if (pwVal !== cfVal) pwMsgs.push('ERROR: Passwords do not match');
      if (/"/.test(pwVal)) pwMsgs.push('ERROR: Password must not contain double quotes (")');
      if (uid && pwVal.toLowerCase().includes(uid)) pwMsgs.push('ERROR: Password cannot contain your User ID');

      const pass = () => `<span class="badge pass">PASS</span>`;
      const fail = s => `<span class="badge fail">${s}</span>`;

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
          Desired Salary: $${intl.format($("salary")?.value || 0)}/year
        </div>

        <div style="margin-top:8px">
          <strong>Symptoms</strong><br>
          <pre style="white-space:pre-wrap;margin:0">${escapeHTML($("symptoms")?.value || '')}</pre>
        </div>

        <div style="margin-top:8px">
          <strong>User ID</strong> — ${escapeHTML(uid)} ${pass()}<br>
          <strong>Password</strong> — (hidden)
          ${pwMsgs.length ? ' ' + fail(pwMsgs.join('; ')) : ' ' + pass()}
        </div>

        <div class="actions" style="margin-top:10px">
          <button type="button" class="btn primary" id="finalSubmit">SUBMIT</button>
          <button type="button" class="btn ghost" id="closeReview">Close Review</button>
        </div>
      `;

      const panel = $("review");
      if (!panel) return;
      panel.setAttribute("aria-live", "polite"); // accessibility improvement
      panel.innerHTML = html;
      panel.hidden = false;

      $("closeReview").onclick = ()=>{ panel.hidden = true; };
      $("finalSubmit").onclick = ()=>{
        if(!dobOK || pwMsgs.length){
          alert('Please fix the errors shown in the review.');
          return;
        }
        f.requestSubmit();
      };
    });
  }

  // Submit validation (final gate)
  const form = $("patientForm");
  if (form){
    form.addEventListener('submit', (e)=>{
      const uid = ($("userId")?.value || "").trim().toLowerCase();
      const pwVal = $("password")?.value || "";
      const cfVal = $("confirm")?.value || "";
      const dobVal = $("dob")?.value.trim() || "";

      const dobOK = validateDOB(dobVal);

      const pwMsgs = [];
      if (pwVal !== cfVal) pwMsgs.push('• Passwords do not match');
      if (/"/.test(pwVal)) pwMsgs.push('• Password must not contain double quotes (")');
      if (uid && pwVal.toLowerCase().includes(uid)) pwMsgs.push('• Password cannot contain your User ID');

      // Reflect live validity states before submit
      if ($("dob")) markInvalid($("dob"), !dobOK, "DOB is out of allowed range.");
      if ($("password") && $("confirm")){
        const anyPwErr = pwMsgs.length > 0;
        markInvalid($("password"), anyPwErr, pwMsgs.join(' '));
        markInvalid($("confirm"), pwVal !== cfVal, "Passwords do not match");
      }

      if(!e.target.reportValidity() || !dobOK || pwMsgs.length){
        e.preventDefault();
        alert(
          ['Please correct the following:',
           (!dobOK ? '• DOB out of allowed range' : ''),
           (pwMsgs.length ? pwMsgs.join('\n') : '')
          ].filter(Boolean).join('\n')
        );
      }
    });

    // Cleanup on reset
    form.addEventListener('reset', ()=>{
      const panel = $("review");
      if (panel) panel.hidden = true;
      [$("dob"), $("password"), $("confirm")].forEach(el => el && markInvalid(el, false));
      // reset salary output
      if (salary && salaryOut){
        setTimeout(()=> (salaryOut.textContent = intl.format(salary.value)), 0);
      }
    });
  }
});
