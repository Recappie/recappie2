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
    if (error_id == '1') {
      errorContainer.innerHTML = 'Error in signup. Please make sure your email is typed correctly, the passwords you entered match and that they are at least 8 characters long.';
    }
    else if (error_id == '2') {
      errorContainer.innerHTML = 'Email or Username unavailable. Please try another';
    }
    else if (error_id == '3') {
      errorContainer.innerHTML = 'Passwords do not match';
    }

    const username = document.getElementById('username');
    username.addEventListener('keyup', function() { checkUsername(username.value).then(function(value) {const
    usernameCheck = document.getElementById('username_check'); usernameCheck.innerText = value; if (value == 'Username available'){
    usernameCheck
    .setAttribute('class', 'text-success');} else if (value == 'Username taken'){usernameCheck.setAttribute('class',
    'text-danger');}}); })
    } catch (error) {
    console.error(error);
  }
}


