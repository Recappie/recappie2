// Retrieves the chef of of the current user
async function getChefId() {
  const req = '/api/whoami';
  const response = await fetch (req);
  const data = await response.json();
  return data;
}

// Retrieves the chef details from the database given a chef_id
async function getChefDetails(chef_id) {
  const req = '/api/chefs/'.concat(chef_id);
  const response = await fetch (req);
  const data = await response.json();
  return data;
}

// Retrieves ingredient details
async function getIngredientDetails(ingredient_id) {
  const req = '/api/ingredients/'.concat(ingredient_id);
  const response = await fetch (req);
  const data = await response.json();
  return data
}

// Retrieves the difficulty name from a difficulty_id value
async function getDifficultyDetails(difficulty_id) {
  const req = '/api/difficulty/'.concat(difficulty_id);
  const response = await fetch (req);
  const data = await response.json();
  return data;
}

// Retrieves the name of a cuisine from a cuisine_id value
async function getCuisineDetails(cuisine_id) {
  const req = '/api/cuisine/'.concat(cuisine_id);
  if (req === '/api/cuisine/null') {
    return ''
  }
  const response = await fetch (req);
  const data = await response.json();
  return data;
}

// Get the id of the latest recappie
async function getLatestRecappie() {
  const response = await fetch('/api/recent_recappies')
  const data = await response.json();
  return data;
}

// Fetches the last 2 recappies entered into the database
async function fetchLatestRecappieDetails(value) {
  result = [];
  for (let i = 1; i < 3; i++) {
    const path = '/api/recappies/'.concat(value.toString());
    const response = await fetch(path);
    const recappie = await response.json();
    result[i-1] = [`${recappie.ID}`,`${recappie.Title}`, `${recappie.Media}`];
    value = value - 1;
  }
  return result;
}

// Fetches the last 2 recappies entered into the database
async function fetchMyRecappieDetails(value) {
  result = [];
  i = 0;
  value.forEach( recappie => { result[i] = [`${recappie.ID}`, `${recappie.Title}`, `${recappie.Media}`]; i++; })
  return result;
}

// Function to insert the recappies returned by fetchLatestRecappieDetails() function into the DOM
async function insertLatestRecappieDetails(value2) {
  html = '';
  value2.forEach(recappie => { html += '<br><a href="/recappies.html?r='; html += recappie[0];  html += '"><p>';
  html +=recappie[1]; html += '</p>'; html += '<p><img src="'; html += recappie[2]; html += '" height="150" width="150"/></p></a>';
  });
  return html
}

// Function to insert the recappies returned by fetchLatestRecappieDetails() function into the DOM
async function insertMyRecappieDetails(value2) {
  html = '';
  value2.forEach(recappie => { html += '<a href="/recappies.html?r='; html += recappie[0];  html += '"><p>';
  html +=recappie[1]; html += '</p>'; html += '<p><img src="'; html += recappie[2]; html += '" height="150" width="150"/></p></a> <a href="/editrecappie.html?r='; html += recappie[0]; html +='">Edit recappie</a></p>';
  });
  return html
}

// Retrieves all of the recappies from the database associated with the provided chef_id
async function getChefRecappies(chef_id) {
  const path = '/api/myrecappies/'.concat(chef_id);
  const response = await fetch(path);
  const data = await response.json();
  return data;
}

async function getMyRecappiesNew() {
  const path = '/api/myrecappies';
  const response = await fetch(path);
  const data = await response.json();
  return data;
}

async function followChef(chef_id) {
  const follow_path = '/api/followchef/'.concat(chef_id);
  const unfollow_path = '/api/unfollowchef/'.concat(chef_id);
  const followText = document.getElementById('follow_text');
  if(followText.innerText == 'Follow chef'){
    const response = await fetch(follow_path);
    const data = await response.json();
    const followText = document.getElementById('follow_text');
    followText.innerText = 'Unfollow';
    return data;
  }
  else if (followText.innerText == 'Unfollow') {
    const response = await fetch(unfollow_path);
    const data = await response.json();
    followText.innerText = 'Follow chef';
    return data;
  }
  else {
    return '';
  }
}


async function followStatus(chef_id) {
  const path = '/api/followstatus/'.concat(chef_id);
  const response = await fetch(path);
  const data = await response.json()
  result = data['follow'];
  return result
}

async function blockChef(chef_id) {
  const path = '/api/blockchef/'.concat(chef_id);
  const response = await fetch(path);
  const data = await response.json()
  window.location.reload();
  return ''
}

async function unblockChef(chef_id) {
  const path = '/api/unblockchef/'.concat(chef_id);
  const response = await fetch(path);
  const data = await response.json()
  window.location.reload();
  return ''
}

async function getMyFavourites() {
  const path = '/api/myfavourites';
  const response = await fetch(path);
  const data = await response.json();
  //console.log(data);
  return data;
}

async function getMyFollowers() {
  const path = '/api/myfollowers';
  const response = await fetch(path);
  const data = await response.json();
  //console.log(data);
  return data;
}

async function getMyBlocked() {
  const path = '/api/myblocked';
  const response = await fetch(path);
  const data = await response.json();
  //console.log(data);
  return data;
}

async function getChefsFollowed() {
  const path = '/api/myfollowed';
  const response = await fetch(path);
  const data = await response.json();
  //console.log(data);
  return data;
}

async function checkFavourite(recappie_id) {
  const path = '/api/checkfavourite/'.concat(recappie_id);
  const response = await fetch(path);
  const data = await response.json();
  return data;
}

async function addFavourite() {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  fav_icon = document.getElementById('favourite');
  current_status = fav_icon.getAttribute('class');
  if (current_status === 'fa fa-star-o') {
    fav_icon.setAttribute('class', 'fa fa-star');
    const path = '/api/addfavourite/'.concat(recappie_id);
    const response = await fetch(path);
    const data = await response.json();
    return data;
  }
  else if (current_status === 'fa fa-star') {
    fav_icon.setAttribute('class', 'fa fa-star-o');
    const path = '/api/removefavourite/'.concat(recappie_id);
    const response = await fetch(path);
    const data = await response.json();
    return data;
  }
  else {
    return 0;
  }

}

async function getRecentRecappiesNew() {
  const path = '/api/recentrecappies';
  const response = await fetch(path);
  const data = await response.json();
  return data;
}

async function getPopularRecappies() {
  const path = '/api/popularrecappies';
  const response = await fetch(path);
  const data = await response.json();
  return data;
}

// Updates the database with the new chef description
async function updateChefDescription(description, chef_id) {

  descriptionJSON = JSON.stringify({'description': description});
  const path = '/api/updateChefDescription/'.concat(chef_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: descriptionJSON
  });
  const data = await response.json();
  //console.log(data);
  return data;
}

// Update a recappie with a new title
async function updateRecappieTitle(recappie_id, title) {
  msg = 'Updating recappie ';
  msg += recappie_id;
  msg += ' with new title '
  msg += title;
  //console.log(msg);

  const path = '/api/update/title/'.concat(recappie_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "NewValue": title,
    },
  });
  const data = await response.json();
  //console.log(data);
  return data;

};

// Update a recappie with a new description
async function updateRecappieDescription(recappie_id, description) {
  msg = 'Updating recappie ';
  msg += recappie_id;
  msg += ' with new description '
  msg += description;
  //console.log(msg);

  const path = '/api/update/rdescription/'.concat(recappie_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "NewValue": description,
    },
  });
  const data = await response.json();
  //console.log(data);
  return data;
};

// Update the time on a recappie
async function updateTime(recappie_id, time, type) {
  msg = 'Update time to ';
  msg += time;
  msg += ' minutes on recappie ';
  msg += recappie_id;
  msg += ' with type ';
  msg += type
  //console.log(msg);
  route = {'time': '/api/update/rtime/', 'preptime': '/api/update/rpreptime/'}

  const path = route[type].concat(recappie_id);
  //console.log(path)
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "NewValue": time,
    },
  });
  const data = await response.json();
  //console.log(data);
  return data;
}

// Update the 'serves' attribute on a recappie
async function updateServes(recappie_id, serves) {
  msg = 'Update serves to ';
  msg += serves;
  msg += ' on recappie ';
  msg += recappie_id;
  //console.log(msg);

  const path = '/api/update/rserves/'.concat(recappie_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "NewValue": serves,
    },
  });
  const data = await response.json();
  //console.log(data);
  return data;
}

// Update the difficulty on a recappie
async function updateDifficulty(recappie_id, difficulty_id) {
  msg = 'Update difficulty on recappie ';
  msg += recappie_id;
  msg += ' to ';
  msg += difficulty_id;
  //console.log(msg);

  const path = '/api/update/rdifficulty/'.concat(recappie_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "NewValue": difficulty_id,
    },
  });
  const data = await response.json();
  //console.log(data);
  return data;
}

// Update the cuisine on a recappie
async function updateCuisine(recappie_id, cuisine) {
  msg = 'Update cuisine on recappie ';
  msg += recappie_id;
  msg += ' to ';
  msg += cuisine;
  //console.log(msg);

  const path = '/api/update/rcuisine/'.concat(recappie_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "NewValue": cuisine,
    },
  });
  const data = await response.json();
  //console.log(data);
  return data;
}

// Update an instruction step on a recappie
async function updateInstructions(recappie_id, step, instruction) {
  msg = 'Updating instruction ';
  msg += step;
  msg += ' of recappie ';
  msg += recappie_id;
  msg += ' with new text: ';
  msg += instruction;
  //console.log(msg);
  var eachLine = instruction.split('\n');
  console.log(eachLine);

  ins = btoa(unescape(encodeURIComponent(eachLine)));
  console.log(ins);

  const path = '/api/updateRecappieInstruction/'.concat(recappie_id).concat('/').concat(step);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "UpdateInstruction": ins,
    },
  });
  const data = await response.json();
  //console.log(data);
  if (data > 1){
    window.location.reload();
  }
  return data;
}

// Delete an instruction step on a recappie
async function deleteInstruction(recappie_id, step) {
  msg = 'Deleting instruction step ';
  msg += step
  msg += ' of recappie ';
  msg += recappie_id;
  //console.log(msg);

  const path = '/api/deleteRecappieInstruction/'.concat(recappie_id).concat('/').concat(step);
  const response = await fetch(path);
  const data = await response.json();
  return data;
}

// Delete an ingredient on a recappie
async function deleteIngredient(recappie_id, ingredient) {
  msg = 'Deleting ingredient ';
  msg += ingredient;
  msg += ' of recappie ';
  msg += recappie_id;
  //console.log(msg);

  const path = '/api/deleteRecappieIngredient/'.concat(recappie_id).concat('/').concat(ingredient);
  const response = await fetch(path);
  const data = await response.json();
  return data;
}

// Update an ingredient on a recappie
async function updateIngredients(recappie_id, ingredient_number, type, new_value) {
  msg = 'Update ingredient ';
  msg += ingredient_number;
  msg += ' of recappie ';
  msg += recappie_id;
  msg += ' with new ';
  msg += type;
  msg += ' with value: ';
  msg += new_value;
  //console.log(msg);

  const path = '/api/updateRecappieIngredient/'.concat(recappie_id).concat('/').concat(ingredient_number).concat('/').concat(type);
  //console.log(path);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "UpdateValue": new_value,
    },
  });
  const data = await response.json();
  //console.log(data);
  //window.location.reload();
  return data;

}

async function updateInfluence(recappie_id, influence) {
  msg = 'Update influence on recappie '.concat(recappie_id.toString());
  msg += ' with influence of: ';
  msg += influence;
  //console.log(msg);
  influenceJSON = JSON.stringify({'influence': influence});

  const path = '/api/updateRecappieInfluence/'.concat(recappie_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: influenceJSON
  });
  return 1;

}

async function updateMealAssociation(recappie_id, meal_id, type) {
  msg = 'Update meal index to associate meal ';
  msg += meal_id;
  msg += ' with recappie ';
  msg += recappie_id;
  msg += ' with type ';
  msg += type;
  //console.log(msg);

  const path = '/api/update/'.concat(type).concat('/').concat(recappie_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "NewValue": meal_id
    }
  });
  const data = await response.json();
  //console.log(data);
  return data;
}

async function updateRecappieViews(recappie_id) {
  msg = 'Add a view for recappie '.concat(recappie_id);
  //console.log(msg);

  const path = '/api/updateRecappieView/'.concat(recappie_id);
  const response = await fetch(path);
  return;
}


function shareOnWhatsApp() {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  const textToShare = encodeURIComponent("Check out what I'm cooking");
  const urlToShare = encodeURIComponent("https://recappie.com/recappies.html?r=".concat(recappie_id));
  // Create the WhatsApp share link
  const whatsappLink = `https://wa.me/?text=${textToShare}%20${urlToShare}`;
  window.open(whatsappLink, '_blank');

    }

function shareOnFacebook() {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  // Replace 'your-url' with the URL you want to share
  const urlToShare = encodeURIComponent("https://recappie.com/recappies.html?r=".concat(recappie_id));

  // Open the Facebook share dialog
  window.open(`https://www.facebook.com/sharer/sharer.php?u=${urlToShare}`, '_blank');
}

function shareOnTwitter() {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  // Replace 'your-text' and 'your-url' with the text and URL you want to share
  const textToShare = encodeURIComponent("Check out what I'm cooking");
  const urlToShare = encodeURIComponent("https://recappie.com/recappies.html?r=".concat(recappie_id));

  // Open the Twitter share dialog
  window.open(`https://twitter.com/intent/tweet?text=${textToShare}&url=${urlToShare}`, '_blank');
}

function shareOnInstagram() {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  // Replace 'your-text' and 'your-url' with the text and URL you want to share
  const textToShare = encodeURIComponent("Check out what I'm cooking");
  const urlToShare = encodeURIComponent("https://recappie.com/recappies.html?r=".concat(recappie_id));

  // Create the Instagram share link
  const instagramLink = `https://www.instagram.com/share?url=${urlToShare}&caption=${textToShare}`;

  // Open the Instagram share link
  window.open(instagramLink, '_blank');
}

async function shareGeneric() {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  const path = '/api/recappies_new/'.concat(recappie_id);
  const response = await fetch(path);
  const recappie = await response.json();
  const image_url = `${recappie.Media}`;
  const title = `${recappie.Title}`.concat(' from Recappie');
  const filename = `${recappie.Title}`.concat('.png');
  const response2 = await fetch(image_url);
  const blob = await response2.blob();
  const filesArray = [
    new File(
      [blob],
      filename,
      {
        type: "image/png",
        lastModified: new Date().getTime()
      }
    )
  ];

  if (navigator.share) {
    navigator.share({
      title: title,
      text: "Check out what I'm cooking: ".concat(window.location.href.toString()),
      url: window.location.href,
      files: filesArray
    })
    } else {
      alert('Sorry, sharing is not supported by your device');
    }
  }

function cookieConsent() {
  const cookieBanner = document.getElementById('cookie-consent-banner');
  const acceptCookiesButton = document.getElementById('accept-cookies');
  const cookieMessage = document.getElementById('cookie-message');
  cookieMessage.innerText = 'This website uses cookies to ensure you get the best experience on our website. These cookies are essential to the running of the site. No cookies are set for the purposes of tracking your activity beyond whether you are logged in or not.';
  // Check if the user has already accepted cookies
  const hasConsent = document.cookie.includes('cookieConsent=true');

  if (!hasConsent) {
    // Display the cookie consent banner
    cookieBanner.classList.remove('hidden');
  }

  // Handle the "OK" button click
  acceptCookiesButton.addEventListener('click', function () {
    // Set a cookie to remember the user's consent
    document.cookie = 'cookieConsent=true; max-age=31536000'; // 1 year expiration

    // Hide the cookie consent banner
    cookieBanner.classList.add('hidden');

  });
}

async function getSearchResults(query) {
  //console.log('In query function for '.concat(query))
  //const searchResults = getSearchResults(query).then
  if(query.length < 3){
    //console.log('Query length too short, returning');
    return ''
  }
  else{
    //console.log('Sending query to backend');
    const response = await fetch('/api/search/', {
      method: "POST",
      headers: {
        "Query": query
      }
    });
    const results = response.json();
    //console.log(results);
    return results
  }
}

async function checkUsername(username) {
  //console.log('Checking username: '.concat(username));
  const response = await fetch('/api/checkusername/'.concat(username));
  const result = response.json();
  //const result = 'Result goes here';
  return result;
}

function insertSearchResults(results) {
  parentElement = document.getElementById('search_results');
  parentElement.innerHTML = '';
  if (results.length == 0){
    d = document.createElement('div');
    d.setAttribute('class', 'col-md-8 col-sm-8');
    d.innerHTML = '<br><h3>No results, be the first to make this Recappie<h3>';
    parentElement.appendChild(d);
  }
  for (i = 0; i < results.length; i++) {
    //console.log(results[i])
    d = document.createElement('div');
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a id="title_';
    html += i.toString();
    html += '" href="';
    if (results[i].Type == 'recappie'){
      html += '/recappies.html?r=';
    }
    else{
      html += '/chef?c=';
    }
    html += results[i].ID;
    html += '"></a>';
    html += '<br><p id="chef_';
    html += i.toString();
    html += '">';
    if (results[i].Type == 'recappie') {
      html += 'by ';
    }
    html += 'chef';
    //html += results[i].Chef;
    html += '</p><hr/></h2></div><div class="pricing-thumb-image"><a href="';
    if (results[i].Type == 'recappie'){
      html += '/recappies.html?r=';
    }
    else{
      html += '/chef?c=';
    }
    html += results[i].ID;
    html += '">';
    html += '<img src="';
    html += results[i].Media;
    html += '" height="50%" width="80%"/></a></div></div></div>';
    d.innerHTML = html;
    parentElement.appendChild(d);
    document.getElementById('title_'.concat(i.toString())).innerText = results[i].Title.replace('&amp;', '&').replace
    ('&#x27;','\'');;
    chef = document.getElementById('chef_'.concat(i.toString()));
    chef_string = '';
    if (results[i].Type == 'recappie') {
      chef_string += 'by ';
    }
    chef_string += results[i].Chef;
    chef.innerText = chef_string;

  }
}

function createAppointment(date) {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  msg = 'Create appointment for '.concat(date);
  msg += ' linking to recappie ';
  msg += recappie_id;
  //console.log(msg)
  path = '/api/generate-ical/'.concat(recappie_id).concat('/').concat(date);
  window.open(path);
}

async function deleteMedia(recappie_id, media) {
  msg = 'Deleting media from recappie id: '.concat(recappie_id);
  msg += ' which has media link: '.concat(media);
  //console.log(msg);

  path = '/api/removemedia/'.concat(recappie_id);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Media": media,
    },
  });
  const results = response.json();
  window.location.reload();
  return results;
}

async function deleteRecappie() {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  msg = 'Deleting recappie: '.concat(recappie_id);
  //console.log(msg);
  path = '/api/deleterecappie/'.concat(recappie_id);
  const response = await fetch(path);
  const results = response.json();
  window.location.replace('/cookbook');
  return results;

}

async function assignInstructionMedia(step, media) {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  msg = 'Updating media for recappie '.concat(recappie_id).concat(' step ').concat(step.toString());
  msg += ' to new image '.concat(media);
  //console.log(msg);

  path = '/api/assignInstructionMedia/'.concat(recappie_id).concat('/').concat(step);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Media": media,
    },
  });
  const results = response.json();
  reload_url = '/editrecappie?r='.concat(recappie_id);
  window.location.replace(reload_url);
  return results;

}

async function getAllIngredients() {
  path = '/api/getAllIngredients/'
  const response = await fetch(path);
  const results = response.json()
  return results;
}

async function getAllUnits() {
  path = '/api/getAllUnits/'
  const response = await fetch(path);
  const results = response.json()
  return results;
}

async function getAllCuisine() {
  path = '/api/getAllCuisine/'
  const response = await fetch(path);
  const results = response.json()
  return results;
}

async function submitReview() {
  const url = new URL(window.location.href);
  const recappie_id = url.searchParams.get('r');
  scoreElement = document.getElementById('recappie_rating_score');
  rating = scoreElement.innerText;
  reviewElement = document.getElementById('recappie_review');
  review = reviewElement.value;

  cookies = document.cookie;
  if (cookies.includes('recappie')){
    //msg = 'Submitting a review with a rating score of '.concat(rating);
    //msg += ' with the review: '.concat(review);
    //console.log(msg);

    reviewJSON = JSON.stringify({'review': review, 'rating': rating});

    // Use updateRecappieInfluence as template for passing data back to python backend
    const path = '/api/addRecappieReview/'.concat(recappie_id);
    const response = await fetch(path, {
      method: "POST",
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: reviewJSON
    });
    alert('Thanks for submitting your review. This will replace any previous review you have left for this recappie');
  }
  else {
    alert('You must be logged in to submit a review');
  }
}

async function resetPassword() {
  const email = document.getElementById('username');
  msg = 'Send a password reset link for account: ';
  msg += email.value;
  //console.log(msg);

  path = '/api/resetpassword/'.concat(email.value);
  const response = await fetch(path);

  const message = document.getElementById('message');
  message.innerText = 'If an account exists for this email, a reset link will be sent to it';

}

async function changeUsername() {
  new_username = document.getElementById('username').value;
  msg = 'Updating username with new value: ';
  msg += new_username;
  //console.log(msg);

  const path = '/api/updatechefusername/'.concat(new_username);
  const response = await fetch(path);
  const data = await response.json();
  //console.log(data);
  window.location.replace('/account?msg=0');
  return data;

}

async function insertRecentRecappies(recappie_list) {
  for(i=0; i < recappie_list.length; i++){
    parentElement = document.getElementById('recent_recappies');
    d = document.createElement("div");
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a id="title_';
    html += recappie_list[i].ID.toString();
    html += '" href="/recappies.html?r=';
    html += recappie_list[i].ID;
    html += '"></a>'
    //html += recappie_list[i].Title;
    html += '<br><p id="chef_';
    html += recappie_list[i].ID.toString();
    html += '">by ';
    //html += recappie_list[i].Chef;
    html += '</p><hr/></h2></div><div class="pricing-thumb-image"><a href="recappies.html?r=';
    html += recappie_list[i].ID.toString();
    html += '"><img src="';
    html += recappie_list[i].Media;
    html += '" height="50%" width="80%"/></a></div></div></div>';
    d.innerHTML = html;
    parentElement.appendChild(d);
    chef = document.getElementById('chef_'.concat(recappie_list[i].ID.toString()));
    chef.innerText = 'by '.concat(recappie_list[i].Chef);
    title = document.getElementById('title_'.concat(recappie_list[i].ID.toString()));
    title.innerText = recappie_list[i].Title.replace('&amp;', '&').replace('&#x27;','\'');

  }
}