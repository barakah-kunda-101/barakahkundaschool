let showingLogin = true;
const initialToggleText = document.getElementById('toggle-link').innerText;

function toggleForm() {
  showingLogin = !showingLogin;
  document.getElementById('loginForm').style.display = showingLogin ? 'flex' : 'none';
  document.getElementById('registerForm').style.display = showingLogin ? 'none' : 'flex';
  document.getElementById('form-title').innerText = showingLogin ? 'Log In' : 'Create Account';
  document.getElementById('toggle-link').innerText = showingLogin
    ? initialToggleText
    : 'Already have an account? Log in.';
  document.getElementById('form-error').innerText = '';
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login_username').value;
  const password = document.getElementById('login_password').value;

  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const result = await res.json();

  if (res.ok) {
    window.location.href = result.must_change_password ? '/change-password' : '/';
  } else {
    document.getElementById('form-error').innerText = result.message;
  }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    username: document.getElementById('reg_username').value,
    phone: document.getElementById('reg_phone').value,
    password: document.getElementById('reg_password').value
  };
  const emailField = document.getElementById('reg_email');
  if (emailField) payload.email = emailField.value;

  const res = await fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const result = await res.json();

  if (res.ok) {
    alert(result.message);
    toggleForm();
  } else {
    document.getElementById('form-error').innerText = result.message;
  }
});
