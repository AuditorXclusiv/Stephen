 /*
Extra Credit Summary:
- Dynamic progress bar (DOMContentLoaded + input listeners)
- Fetch API state dropdown
- ZIP auto-fill via 3rd party API
- Cookies welcome message
- LocalStorage Remember Me feature
- Modal review before submission
- Custom validation rules
*/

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
// Progress Bar (Enhancement #3)
// ===============================
function updateProgressBar() {
  const form = $("patientForm");
  const bar = $("progressFill");
  const label = $("progressLabel");
  if (!form || !bar || !label) return;

  // List the fields that count toward "completion"
  const requiredFields = [
    form.fname,
    form.lname,
    form.dob,
    form.ssn,
    form.addr1,
    form.city,
    form.state,
    form.zip,
    form.email,
    form.phone,
    form.userId,
    form.password,
    form.confirm
  ];

  let filled = 0;
  let total = 0;

  requiredFields.forEach(field => {
    if (!field) return;
    total++;
    if (field.value && field.value.trim() !== "") {
      filled++;
    }
  });

  const percent = total === 0 ? 0 : Math.round((filled / total) * 100);
  bar.style.width = percent + "%";
  label.textContent = `Form completion: ${percent}%`;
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
// ZIP API – auto-fill city/state
// ===============================
async function lookupZip(zip) {
  try {
    const res = await fetch(`https://api.zippopotam.us/us/${zip}`);
    if (!res.ok) return;

    const data = await res.json();
    const place = data.places && data.places[0];
    if (!place) return;

    const cityInput = $("city");
    const stateSelect = $("state");

    if (cityInput) cityInput.value = place["place name"];
    if (stateSelect) {
      const abbr = place["state abbreviation"];
      stateSelect.value = abbr; // assumes your <option> values are state abbreviations
    }
  } catch (err) {
    console.error("ZIP lookup failed:", err);
  }
}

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
    //  ZIP blur listener – calls the 3rd-party API
  const zipInput = $("zip");
  if (zipInput) {
    zipInput.addEventListener("blur", () => {
      const match = zipInput.value.trim().match(/\d{5}/); // grab first 5 digits
      if (match) {
        lookupZip(match[0]); // call the API helper
      }
    });
  }


  // 🔹 Progress bar hooks (Enhancement #3)
  if (form) {
    form.addEventListener("input", updateProgressBar);
    form.addEventListener("change", updateProgressBar);
    // Initial state on load
    updateProgressBar();
  }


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
  // Review button behavior (MODAL VERSION)
  // =========================
  const modal = $("reviewModal");
  const closeModalBtn = $("closeModal");
  const goBackBtn = $("goBackBtn");
  const modalSubmitBtn = $("modalSubmitBtn");

  function openModal() {
    if (modal) modal.style.display = "block";
  }

  function closeModal() {
    if (modal) modal.style.display = "none";
  }

  if (reviewBtn && form) {
    reviewBtn.addEventListener("click", () => {
      // Built-in constraints first
      if (!form.reportValidity()) return;

      const get = id => ($(id)?.value || "").trim();

      const fnameVal = get("fname");
      const miVal    = get("mi");
      const lnameVal = get("lname");
      const fullName = [fnameVal, miVal, lnameVal].filter(Boolean).join(" ");

      const dobStr = get("dob");
      const addr   = `${get("addr1")} ${get("addr2")}`.trim();
      const city   = get("city");
      const state  = get("state");
      const zip    = get("zip");
      const phone  = get("phone");
      const email  = get("email");
      const userIdVal = get("userId");
      const ssnVal = get("ssn");

      // Obscure sensitive fields
      const maskedSsn = ssnVal
        ? "***-**-" + ssnVal.replace(/\D/g, "").slice(-4)
        : "(not provided)";

      const pwVal = get("password");
      const confirmVal = get("confirm");

      const pwErrors = [];
      if (pwVal !== confirmVal) pwErrors.push("Passwords do not match");
      if (/"/.test(pwVal)) pwErrors.push('Password must not contain double quotes (")');
      if (userIdVal && pwVal.toLowerCase().includes(userIdVal.toLowerCase())) {
        pwErrors.push("Password cannot contain your User ID");
      }

      // Fill modal fields
      $("mName").textContent     = fullName || "(missing)";
      $("mDob").textContent      = dobStr   || "(missing)";
      $("mAddress").textContent  = addr     || "(missing)";
      $("mLocation").textContent = `${city}, ${state} ${zip}`.trim();
      $("mPhone").textContent    = phone    || "(missing)";
      $("mEmail").textContent    = email    || "(missing)";
      $("mUserId").textContent   = userIdVal || "(missing)";
      $("mSsn").textContent      = maskedSsn;

      $("mPassword").textContent = pwErrors.length ? "ERROR" : "<good>";

      // If password or DOB invalid, don't open modal
      const dobOK = validateDOB(dobStr);
      if (!dobOK || pwErrors.length) {
        alert("Please fix DOB and password issues before reviewing.");
        return;
      }

      openModal();
    });
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", closeModal);
  }
  if (goBackBtn) {
    goBackBtn.addEventListener("click", closeModal);
  }

  if (modal) {
    // Close modal when clicking outside content
    window.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  if (modalSubmitBtn && form) {
    modalSubmitBtn.addEventListener("click", () => {
      // Run final validation and submit
      if (!form.reportValidity()) return;
      form.requestSubmit();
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