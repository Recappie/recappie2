document.addEventListener('DOMContentLoaded', () => {
  fetchIndex();
});


async function fetchIndex() {
  try {

    // Code goes here
    cookieConsent();

    // Get the div for the search box and results and set an event listener
    const searchBox = document.getElementById('search_query');
    searchBox.addEventListener('keyup', function() { getSearchResults(searchBox.value)
    .then(function(value)
    {insertSearchResults(value)}); })

    const popularRecappieDetails = getPopularRecappies().then(function(value) {insertRecentRecappies
    (value); })


  } catch (error) {
    console.error(error);
}
}