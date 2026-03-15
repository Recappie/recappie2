document.addEventListener('DOMContentLoaded', () => {
  fetchCookbook();
});

function addNewRecappie() {
 const chef_idPromise = getChefId().then(function(value) {const path='/addNewRecappie/'.concat
 (value); const response = fetch(path).then(function(value2) { window.location.href = value2.url });});
}

function showUpload() {
  iconElement = document.getElementById('icon_upload_button');
  iconElement.removeAttribute('hidden');
}

function insertMyRecappies(recappie_list) {
  for(i=0; i < recappie_list.length; i++){
    parentElement = document.getElementById('chef_recappies');
    d = document.createElement("div");
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a id="my_title_';
    html += recappie_list[i].ID.toString();
    html += '" href="/recappies.html?r=';
    html += recappie_list[i].ID;
    html += '">';
    //html += recappie_list[i].Title;
    html += '</h2></div><div class="pricing-bottom-left"><a href="/editrecappie?r=';
    html += recappie_list[i].ID;
    html += '"class = "section-btn pricing-btn">edit</a></div>';
    html += '<div class="pricing-thumb-image"><a href="/recappies.html?r='
    html += recappie_list[i].ID;
    html += '"><img src="';
    html += recappie_list[i].Media;
    html += '"/></a></div></div></div>'
    d.innerHTML = html;
    parentElement.appendChild(d);
    title = document.getElementById('my_title_'.concat(recappie_list[i].ID.toString()));
    title.innerText = recappie_list[i].Title.replace('&amp;', '&').replace('&#x27;','\'');
  }
}

function insertMyFavourites(recappie_list) {
  for(i = 0; i < recappie_list.length; i++){
    parentElement = document.getElementById('chef_favourites');
    d = document.createElement('div');
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a id="title_fav_';
    html += recappie_list[i].ID.toString();
    html += '" href="/recappies.html?r=';
    html += recappie_list[i].ID;
    html += '">';
    //html += recappie_list[i].Title;
    html += '</a><p id="chef_fav_';
    html += recappie_list[i].ID.toString();
    html += '">by ';
    //html += recappie_list[i].Chef;
    html += '</p><hr/></h2></div><div class="pricing-thumb-image"><a href="/recappie.html?r=';
    html += recappie_list[i].ID;
    html += '"><img src="';
    html += recappie_list[i].Media;
    html += '" /></a></div></div></div>'
    d.innerHTML = html;
    parentElement.appendChild(d);
    title = document.getElementById('title_fav_'.concat(recappie_list[i].ID.toString()));
    title.innerText = recappie_list[i].Title.replace('&amp;', '&').replace('&#x27;','\'');;
    chef = document.getElementById('chef_fav_'.concat(recappie_list[i].ID.toString()));
    chef.innerText = 'by '.concat(recappie_list[i].Chef);

  }
}



function insertChefsFollowed(chefs_list) {
  for(i = 0; i < chefs_list.length; i++){
    const tabElement = document.getElementById('following');
    tabElement.innerText = 'Following ('.concat(chefs_list.length.toString()).concat(')');
    parentElement = document.getElementById('chefs_followed');
    d = document.createElement("div");
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a href="/chef?c=';
    html += chefs_list[i].ID;
    html += '">';
    html += chefs_list[i].Name;
    html += '<hr/></h2></div><div class="pricing-thumb-image"><img src="';
    html += chefs_list[i].Icon;
    html += '" height="50% width="80%/></a></div></div></div>';
    d.innerHTML = html;
    parentElement.appendChild(d);
  }
}

function insertChefsFollowing(chefs_list) {
  for(i = 0; i < chefs_list.length; i++){
    const tabElement = document.getElementById('followers');
    tabElement.innerText = 'Followers ('.concat(chefs_list.length.toString()).concat(')');
    parentElement = document.getElementById('my_followers');
    d = document.createElement("div");
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a href="/chef?c=';
    html += chefs_list[i].ID;
    html += '">';
    html += chefs_list[i].Name;
    html += '<hr/></h2></div><div class="pricing-thumb-image"><img src="';
    html += chefs_list[i].Icon;
    html += '" height="50% width="80%/></a><button class="section-btn pricing-btn" onclick="blockChef(';
    html += chefs_list[i].ID;
    html += ');">Block chef</button></div></div></div>';
    d.innerHTML = html;
    parentElement.appendChild(d);
  }
}


async function fetchCookbook() {
  try {

    cookieConsent();
    // Get the chef icon and place into the HTML
    const chefIconContainer = document.getElementById('chef_icon');

    // Get the container for the chef name and place into the HTML
    const chefNameContainer = document.getElementById('chef_name');

    // Get the chef description and place into the HTML
    const chefDescriptionContainer = document.getElementById('chef_description');

    // Insert the chef's recappies into the 'My recappies' section
    const myRecappiesDetails = getMyRecappiesNew().then(function(value) {insertMyRecappies(value);});

    // Get the chef's favourites and insert into the 'My favourites' section
    const myFavouritesContainer = getMyFavourites().then(function(value) {insertMyFavourites(value);});

    // Get the div for the 'Recent Recappies' section

    // Retrieve any message form URL params for previous icon changes
    const url = new URL(window.location.href);
    const msg = url.searchParams.get('msg');
    if (msg == '0'){
      alert('Icon change successful');
    }
    if (msg == '1'){
      alert('Not an image file');
    }
    if (msg=='2'){
      alert('File too big');
    }

    //const recentRecappieDetails = getRecentRecappiesNew().then(function(value) {insertRecentRecappies
    //(value); })

    const popularRecappieDetails = getPopularRecappies().then(function(value) {insertRecentRecappies
    (value); })

   // Get the chefs followed and insert into tab
   const followedChefDetails = getChefsFollowed().then(function(value) {insertChefsFollowed(value);});

   const myFollowers = getMyFollowers().then(function(value) {insertChefsFollowing(value);});

    // Once chef ID retrieved, fill in chef details
    const chef_idPromise = getChefId().then(function(value) { chefPromise = getChefDetails
    (value)
    .then(function(value2)
    {icon_html='<img src="';icon_html+=value2.Icon;icon_html+='" alt="Chef icon" width="200" height="200"/>';
    chefIconContainer.innerHTML+=icon_html;description_html =value2.Description;
    chefDescriptionContainer.innerText = description_html; chefNameContainer.innerText = value2.Name;
    }
    ); // OLD STUFF WENT HERE
    });

    // Add an event listener to handle changes to chef description
    chefDescriptionContainer.addEventListener('blur', function() { chef_idPromise2 = getChefId().then(function(value)
    {updateChefDescription(chefDescriptionContainer
    .innerText, value);})});


    iconInputContainer = document.getElementById('icon_upload');
    iconInputContainer.addEventListener('onClick', showUpload())

  // Get the div for the search box and results and set an event listener
  const searchBox = document.getElementById('search_query');
  searchBox.addEventListener('keyup', function() { getSearchResults(searchBox.value).then(function(value) {insertSearchResults(value)}); })

  const iconForm = document.getElementById('icon_form');
  const mediaUpload = document.getElementById('new_icon');
  mediaUpload.addEventListener('change', function(){iconForm.submit();});

  } catch (error) {
    console.error(error);
  }
}


