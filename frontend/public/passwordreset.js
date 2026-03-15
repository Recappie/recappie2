document.addEventListener('DOMContentLoaded', () => {
  fetchLogin();
});


async function fetchLogin() {
  try {
    cookieConsent();
    // Code goes here
    const errorContainer = document.getElementById('formError');
    const url = new URL(window.location.href);
    const error_id = url.searchParams.get('errors');
    console.log(error_id);
    if (error_id == '3') {
      errorContainer.innerHTML = 'Passwords entered do not match';
    }
    else if (error_id == '2') {
      errorContainer.innerHTML = 'Password length too short';
    }
    else if (error_id == '1') {
      errorContainer.innerHTML = 'General error';
    }
    } catch (error) {
    console.error(error);
  }
}


