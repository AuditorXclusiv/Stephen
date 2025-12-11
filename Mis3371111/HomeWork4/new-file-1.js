// ===============================
// Helpers & Globals
// ===============================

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
  return (s||'').replace(/[&<>"']/g,c=>({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));
}

// ===============================
// DOB utilities
// ===============================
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
  const m = (mdy||"").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if(!m) return false;
  const d = new Date(+m[3], +m[1]-1, +m[2]);
  const today = new Date(); today.setHours(0,0,0,0);
  const min = new Date(today.getFullYear()-120, today.getMonth(), today.getDate());
  return d >= min && d <= today;
}

// ===============================
// Fetch API – load state options
// ===============================
async function loadStateOptions() {
  console.log("loadStateOptions called"); // debug

  const stateSelect = $("state");
  if (!stateSelect) {
    console.error("State <select> element not found.");
    return;
  }

  try {
    // NOTE: match the exact filename/capitalization
    const response = await fetch("State-options.html");
    console.log("Fetch made for State-options.html, status:", response.status); // debug

    if (!response.ok) {
      throw new Error("Network response was not ok: " + response.status);
    }

    const optionsHtml = await response.text();
    stateSelect.innerHTML = optionsHtml;

  } catch (error) {
    console.error("Error loading state options:", error);
    stateSelect.innerHTML = '<option value="">-- Unable to load states --</option>';
  }
}

// ===============================
// Cookies
// ===============================
function setCookie(name, value, days) {
  const d = new Date();
  d.setTime(d.getTime() + days*24*60*60*1000);
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${d.toUTCString()};path=/`;
}

function getCookie(name) {
  const parts = document.cookie.split(";");
  for (let part of parts) {
    part = part.trim();
    if (part.startsWith(name + "=")) {
      return decodeURIComponent(part.substring(name.length + 1));
    }
  }
  return "";
}

function deleteCookie(name) {
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/`;
}

// ===============================
// Local Storage – save/load form
// ===============================
const LS_KEY = "patientFormData_v4";

function saveFormToLocal() {
  if (!window.localStorage) return;
  const f = $("patientForm");
  if (!f) return;

  const data = {};
  const elements = f.elements;

  for (let el of elements) {
    if (!el.name) continue;
    const n = el.name;

    // Skip secure fields
    if (["ssn", "password", "confirm"].includes(n)) continue;

    if (el.type === "checkbox" || el.type === "radio") {
      // Store arrays for groups
      if (!data[n]) data[n] = [];
      if (el.checked) data[n].push(el.value);
    } else {
      data[n] = el.value;
    }
  }

  localStorage.setItem(LS_KEY, JSON.stringify(data));
}

function loadFormFromLocal() {
  if (!window.localStorage) return;
  const json = localStorage.getItem(LS_KEY);
  if (!json) return;

  let data;
  try {
    data = JSON.parse(json);
  } catch (e) {
    console.error("Error parsing localStorage data", e);
    return;
  }

  const f = $("patientForm");
  if (!f || !data) return;

  const elements = f.elements;
  for (let el of elements) {
    if (!el.name) continue;
    const n = el.name;
    if (data[n] === undefined) continue;

    if (el.type === "checkbox" || el.type === "radio") {
      el.checked = Array.isArray(data[n]) && data[n].includes(el.value);
    } else {
      el.value = data[n];
    }
  }
}

function clearFormLocal() {
  if (!window.localStorage) return;
  localStorage.removeItem(LS_KEY);
}

// ===============================
// MAIN INIT
// ===============================
document.addEventListener('DOMContentLoaded', ()=>{
  console.log("DOM loaded"); // debug

  // ✅ Load state dropdown via Fetch API
  loadStateOptions();

  // Dynamic date
  const elDate = $("dynamicDate");
  if (elDate) elDate.textContent = new Date().toLocaleString();

  // Initialize DOB hint
  setDobHint();

  const phone = $("phone");
  const userId = $("userId");
  const salary = $("salary");
  const salaryOut = $("salaryOut");
  const dob = $("dob");
  const pw = $("password");
  const cf = $("confirm");
  const reviewBtn = $("reviewBtn");
  const form = $("patientForm");
  const rememberMe = $("rememberMe");
  const fname = $("fname");
  const welcomeMsg = $("welcomeMsg");
  const cookieNameSpan = $("cookieName");
  const newUserToggle = $("newUserToggle");

  // =========================
  // Cookie greeting / FIRST LOAD
  // =========================
  const existingName = getCookie("firstName");
  if (existingName) {
    if (welcomeMsg) welcomeMsg.textContent = `Welcome back, ${existingName}!`;
    if (cookieNameSpan) cookieNameSpan.textContent = existingName;

    // Prefill first name if empty
    if (fname && !fname.value) fname.value = existingName;

    // If "Remember Me" is checked, repopulate local form data
    if (rememberMe && rememberMe.checked) {
      loadFormFromLocal();
    }
  } else {
    if (welcomeMsg) welcomeMsg.textContent = "Welcome, New User!";
    if (cookieNameSpan) cookieNameSpan.textContent = "this user";
    if (rememberMe) rememberMe.checked = true;
  }

  // =========================
  // NEW USER TOGGLE
  // =========================
  if (newUserToggle) {
    newUserToggle.addEventListener("change", (e) => {
      if (e.target.checked) {
        // Treat as brand new user
        deleteCookie("firstName");
        clearFormLocal();
        if (form) form.reset();

        if (welcomeMsg) welcomeMsg.textContent = "Welcome, New User!";
        if (cookieNameSpan) cookieNameSpan.textContent = "this user";

        // Re-check Remember Me by default
        if (rememberMe) rememberMe.checked = true;
      }
    });
  }

  // =========================
  // REMEMBER ME + FIRST NAME
  // =========================
  function updateRememberState() {
    if (!rememberMe || !fname) return;

    if (rememberMe.checked) {
      const name = fname.value.trim();
      if (name) {
        setCookie("firstName", name, 2); // 48 hours
      }
      saveFormToLocal();
    } else {
      deleteCookie("firstName");
      clearFormLocal();
    }
  }

  if (rememberMe) {
    rememberMe.addEventListener("change", updateRememberState);
  }

  if (fname) {
    fname.addEventListener("blur", () => {
      if (rememberMe && rememberMe.checked) {
        const name = fname.value.trim();
        if (name) {
          setCookie("firstName", name, 2);
        }
        saveFormToLocal();
      }
    });
  }

  // Whenever form fields change, if Remember Me is on, save to localStorage
  if (form) {
    form.addEventListener("input", () => {
      if (rememberMe && rememberMe.checked) {
        saveFormToLocal();
      }
    });
    form.addEventListener("change", () => {
      if (rememberMe && rememberMe.checked) {
        saveFormToLocal();
      }
    });
  }

  // =========================
  // Phone mask
  // =========================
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
  if (userId){
    userId.addEventListener('blur', (e)=>{
      e.target.value = e.target.value.toLowerCase();
    });
  }

  // Salary live output
  if (salary && salaryOut){
    const updateSalary = () => (salaryOut.textContent = intl.format(salary.value));
    salary.addEventListener('input', updateSalary);
    updateSalary();
  }

  // Live validity: DOB
  if (dob){
    const dobCheck = () => {
      const ok = validateDOB(dob.value.trim());
      markInvalid(dob, !ok, "DOB is out of allowed range.");
    };
    dob.addEventListener('blur', dobCheck);
    dob.addEventListener('input', () => markInvalid(dob, false));
  }

  // Live validity: password + confirm
  const pwPairCheck = () => {
    if (!pw || !cf) return;
    const mismatch = pw.value !== cf.value;
    const hasQuote = /"/.test(pw.value);
    const uidVal = (userId && userId.value) ? userId.value.toLowerCase() : "";
    const containsUID = uidVal && pw.value.toLowerCase().includes(uidVal);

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

  // =========================
  // Review button behavior
  // =========================
  if (reviewBtn){
    reviewBtn.addEventListener('click', ()=>{
      if(!form) return;

      // Ensure built-in validations run first
      if(!form.reportValidity()) return;

      const get = id => ($(id)?.value || "").trim();

      const dobStr = get('dob');
      const dobOK = validateDOB(dobStr);

      const zip = get('zip');
      const zip5 = zip.replace(/\D/g,'').slice(0,5);

      const hx = [...document.querySelectorAll('input[name="hx"]:checked')]
        .map(x=>x.value).join(', ') || 'None';

      const vaccinated = (document.querySelector('input[name="vaccinated"]:checked')||{}).value || '';
      const insurance = (document.querySelector('input[name="insurance"]:checked')||{}).value || '';

      const uidVal = get('userId').toLowerCase();
      const pwVal = get('password');
      const cfVal = get('confirm');

      // recompute pw pair errors (mirrors live check)
      const pwMsgs = [];
      if (pwVal !== cfVal) pwMsgs.push('ERROR: Passwords do not match');
      if (/"/.test(pwVal)) pwMsgs.push('ERROR: Password must not contain double quotes (")');
      if (uidVal && pwVal.toLowerCase().includes(uidVal)) pwMsgs.push('ERROR: Password cannot contain your User ID');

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
          <strong>User ID</strong> — ${escapeHTML(uidVal)} ${pass()}<br>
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

        // Before submitting, respect Remember Me
        if (rememberMe && rememberMe.checked) {
          const name = fname ? fname.value.trim() : "";
          if (name) setCookie("firstName", name, 2);
          saveFormToLocal();
        } else {
          deleteCookie("firstName");
          clearFormLocal();
        }

        form.requestSubmit();
      };
    });
  }

  // =========================
  // Submit validation (final gate)
  // =========================
  if (form){
    form.addEventListener('submit', (e)=>{
      const uidVal = ($("userId")?.value || "").trim().toLowerCase();
      const pwVal = $("password")?.value || "";
      const cfVal = $("confirm")?.value || "";
      const dobVal = $("dob")?.value.trim() || "";

      const dobOK = validateDOB(dobVal);

      const pwMsgs = [];
      if (pwVal !== cfVal) pwMsgs.push('• Passwords do not match');
      if (/"/.test(pwVal)) pwMsgs.push('• Password must not contain double quotes (")');
      if (uidVal && pwVal.toLowerCase().includes(uidVal)) pwMsgs.push('• Password cannot contain your User ID');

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
        return;
      }

      // If valid, sync Remember Me + localStorage one last time
      if (rememberMe && rememberMe.checked) {
        const name = fname ? fname.value.trim() : "";
        if (name) setCookie("firstName", name, 2);
        saveFormToLocal();
      } else {
        deleteCookie("firstName");
        clearFormLocal();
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

      // Also clear local storage on reset
      clearFormLocal();
    });
  }
});
