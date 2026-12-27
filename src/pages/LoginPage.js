import { DolanLogoSvg, getUiIcon } from '../components/Icons.js';
import { CLASS_CODE_OPTIONS } from '../services/api.js';
import { escapeHtml } from '../utils/html.js';

export function createLoginPage({
  initialClassCode = '',
  onLogin,
} = {}) {
  const page = document.createElement('section');
  page.className = 'arena-page login-page page-enter';
  page.setAttribute('aria-label', 'Masuk Akun Siswa DOLAN');

  const normalizedInitial = String(initialClassCode || '').trim().toUpperCase();
  const isKnownInitial = CLASS_CODE_OPTIONS.some((opt) => opt.code === normalizedInitial);
  const defaultSelectValue = isKnownInitial
    ? normalizedInitial
    : normalizedInitial
    ? '__custom__'
    : CLASS_CODE_OPTIONS[0].code;

  page.innerHTML = `
    <div class="arena-decoration arena-decoration--top" aria-hidden="true"></div>
    <div class="arena-decoration arena-decoration--star arena-decoration--star-left" aria-hidden="true">&#10022;</div>
    <div class="arena-decoration arena-decoration--star arena-decoration--star-right" aria-hidden="true">&#10022;</div>

    <div class="arena-content">
      <header class="arena-brand">
        <div class="arena-logo-badge" aria-hidden="true">
          ${DolanLogoSvg({ className: 'arena-logo-svg' })}
        </div>
        <h1>Masuk <span>DOLAN</span></h1>
        <p>Pilih kode kelas dari guru dan masukkan NIS kamu</p>
      </header>

      <form class="arena-form login-form" novalidate>
        <div class="arena-field">
          <label for="login-class-select">Kode Kelas</label>
          <div class="arena-input-wrap">
            <span class="arena-input-icon" aria-hidden="true">
              ${getUiIcon('users', 'arena-field-svg')}
            </span>
            <select id="login-class-select" name="classSelect" class="login-select" aria-describedby="login-error">
              ${CLASS_CODE_OPTIONS.map(
                (opt) => `<option value="${escapeHtml(opt.code)}" ${defaultSelectValue === opt.code ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`
              ).join('')}
              <option value="__custom__" ${defaultSelectValue === '__custom__' ? 'selected' : ''}>Kode kelas lainnya...</option>
            </select>
          </div>
        </div>

        <div class="arena-field login-custom-class-field" ${defaultSelectValue === '__custom__' ? '' : 'hidden'}>
          <label for="login-custom-class">Ketik Kode Kelas</label>
          <div class="arena-input-wrap">
            <span class="arena-input-icon" aria-hidden="true">
              ${getUiIcon('users', 'arena-field-svg')}
            </span>
            <input
              id="login-custom-class"
              name="customClassCode"
              type="text"
              autocomplete="off"
              placeholder="Contoh: KLS-7Q2"
              value="${defaultSelectValue === '__custom__' ? escapeHtml(normalizedInitial) : ''}"
              aria-describedby="login-error"
            />
          </div>
        </div>

        <div class="arena-field">
          <label for="login-nis">NIS Siswa</label>
          <div class="arena-input-wrap">
            <span class="arena-input-icon" aria-hidden="true">
              ${getUiIcon('user', 'arena-field-svg')}
            </span>
            <input
              id="login-nis"
              name="nis"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="Masukkan NIS kamu (contoh: 20261040)"
              aria-describedby="login-error"
            />
          </div>
        </div>

        <p class="arena-error" id="login-error" role="alert" aria-live="polite"></p>

        <button type="submit" class="arena-submit-btn">
          <span>Masuk</span>
          <span class="arena-submit-icon" aria-hidden="true">${loginIcon()}</span>
        </button>
      </form>
    </div>

    <div class="arena-waves" aria-hidden="true">
      <svg viewBox="0 0 430 130" preserveAspectRatio="none">
        <path d="M0 53C72 15 144 23 207 62C278 105 348 86 430 40V130H0V53Z" fill="#789fd1" fill-opacity=".72"/>
        <path d="M0 79C82 46 150 65 218 92C291 121 355 104 430 73V130H0V79Z" fill="#203b60"/>
      </svg>
    </div>
  `;

  const form = page.querySelector('.login-form');
  const classSelect = page.querySelector('#login-class-select');
  const customField = page.querySelector('.login-custom-class-field');
  const customInput = page.querySelector('#login-custom-class');
  const nisInput = page.querySelector('#login-nis');
  const errorEl = page.querySelector('.arena-error');
  const submitBtn = page.querySelector('.arena-submit-btn');

  const showError = (message) => {
    errorEl.textContent = message;
    errorEl.className = 'arena-error';
  };

  classSelect.addEventListener('change', () => {
    const isCustom = classSelect.value === '__custom__';
    customField.hidden = !isCustom;
    if (isCustom) {
      customInput.focus();
    }
    if (errorEl.textContent) showError('');
  });

  customInput.addEventListener('input', () => {
    customInput.closest('.arena-input-wrap').classList.remove('is-invalid');
    if (errorEl.textContent) showError('');
  });

  nisInput.addEventListener('input', () => {
    nisInput.closest('.arena-input-wrap').classList.remove('is-invalid');
    if (errorEl.textContent) showError('');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const isCustom = classSelect.value === '__custom__';
    const classCode = (isCustom ? customInput.value : classSelect.value).trim().toUpperCase();
    const nis = nisInput.value.trim();

    if (isCustom) {
      customInput.closest('.arena-input-wrap').classList.toggle('is-invalid', !classCode);
    }
    nisInput.closest('.arena-input-wrap').classList.toggle('is-invalid', !nis);

    if (!classCode) {
      showError('Kode kelas wajib dipilih atau diisi.');
      if (isCustom) customInput.focus();
      return;
    }
    if (!nis) {
      showError('NIS wajib diisi.');
      nisInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.querySelector('span').textContent = 'Memeriksa akun...';
    showError('');

    try {
      await onLogin?.({ code: classCode, nis });
    } catch (error) {
      showError(error.message || 'Kode kelas atau NIS tidak ditemukan.');
      submitBtn.disabled = false;
      submitBtn.querySelector('span').textContent = 'Masuk';
    }
  });

  return {
    element: page,
    destroy() {},
  };
}

function loginIcon() {
  return `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M10 17l5-5-5-5"/>
      <path d="M15 12H3"/>
      <path d="M14 3h4a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-4"/>
    </svg>
  `;
}
