document.addEventListener('DOMContentLoaded', () => {
  fetchLogin();
});


async function fetchLogin() {
  try {
    cookieConsent();
    const url = new URL(window.location.href);
    const verified = url.searchParams.get('v');
    const msg = url.searchParams.get('msg');
    if (verified == 'false') {
      const errorContainer = document.getElementById('error');
      errorContainer.innerText = 'User account not verified';
    }
    if (msg == 1) {
      const errorContainer = document.getElementById('error');
      errorContainer.innerText = 'Signup has completed successfully, check your account for verification link. You will be able to login once your account is verified';
    }
    if (msg==2) {
      const errorContainer = document.getElementById('error');
      errorContainer.innerText = 'Invalid credentials';
    }
    if (msg==3) {
      const errorContainer = document.getElementById('error');
      errorContainer.innerText = 'Account verified, please login';
    }

  } catch (error) {
    console.error(error);
  }
}


