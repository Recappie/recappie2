document.addEventListener('DOMContentLoaded', () => {
  forgotPassword();
});


async function forgotPassword() {
  try {
    cookieConsent();
    const url = new URL(window.location.href);
    const msg = url.searchParams.get('msg');

  } catch (error) {
    console.error(error);
  }
}


