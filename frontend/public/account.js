document.addEventListener('DOMContentLoaded', () => {
  fetchAccount();
});


function deletechef() {
  if (confirm('Warning! This will permanently delete your account and it cannot be recovered.') == true) {
    window.location.replace('/deleteaccount');
  };
}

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
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a href="/recappies.html?r=';
    html += recappie_list[i].ID;
    html += '">';
    html += recappie_list[i].Title;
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
  }
}

function insertMyFavourites(recappie_list) {
  for(i = 0; i < recappie_list.length; i++){
    parentElement = document.getElementById('chef_favourites');
    d = document.createElement('div');
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a href="/recappies.html?r=';
    html += recappie_list[i].ID;
    html += '">'
    html += recappie_list[i].Title;
    html += '<hr/></h2></div><div class="pricing-thumb-image"><img src="';
    html += recappie_list[i].Media;
    html += '" /></a></div></div></div>'
    d.innerHTML = html;
    parentElement.appendChild(d);
  }
}

function insertRecentRecappies(recappie_list) {
  for(i=0; i < recappie_list.length; i++){
    parentElement = document.getElementById('recent_recappies');
    d = document.createElement("div");
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a href="/recappies.html?r=';
    html += recappie_list[i].ID;
    html += '">'
    html += recappie_list[i].Title;
    html += '<hr/></h2></div><div class="pricing-thumb-image"><img src="';
    html += recappie_list[i].Media;
    html += '" height="50%" width="80%"/></a></div></div></div>'
    d.innerHTML = html;
    parentElement.appendChild(d);
  }
}

function insertChefsFollowed(chefs_list) {
  for(i = 0; i < chefs_list.length; i++){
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

function insertChefsBlocked(chefs_list) {
  for(i=0; i< chefs_list.length; i++){
    parentElement = document.getElementById('my_blocked');
    d = document.createElement('div');
    d.setAttribute('class', 'col-md4 col-sm-6');
    html = '<div class="pricing-thumb"><div class="pricing-title"><h2><a href="/chef?c=';
    html += chefs_list[i].ID;
    html += '">';
    html += chefs_list[i].Name;
    html += '<hr/></h2></div><div class="pricing-thumb-image"><img src="';
    html += chefs_list[i].Icon;
    html += '" height="50% width="80%/></a><button class="section-btn pricing-btn" onclick="unblockChef(';
    html += chefs_list[i].ID;
    html += ');">Unblock chef</button></div></div></div>';
    d.innerHTML = html;
    parentElement.appendChild(d);
  }
}



async function fetchAccount() {
  try {

    cookieConsent();

    const url = new URL(window.location.href);
    const msg = url.searchParams.get('msg');

    if (msg == '0') {
      alert('Username changed');
    }


    // Get the chef icon and place into the HTML
    const chefIconContainer = document.getElementById('chef_icon');

    // Get the container for the chef name and place into the HTML
    const chefNameContainer = document.getElementById('chef_name');

    // Get the chef description and place into the HTML
    const chefDescriptionContainer = document.getElementById('chef_description');

    // Get the number of followers container for the chef
    const chefFollowersContainer = document.getElementById('chef_followers');
    const chefCreatedContainer = document.getElementById('chef_created');

    const myFollowers = getMyFollowers().then(function(value) {insertChefsFollowing(value);});

    // Get chefs blocked and insert into page
    const myBlocked = getMyBlocked().then(function(value) {insertChefsBlocked(value);});

    // Once chef ID retrieved, fill in chef details
    const chef_idPromise = getChefId().then(function(value) { chefPromise = getChefDetails
    (value)
    .then(function(value2)
    {icon_html='<img src="';icon_html+=value2.Icon;icon_html+='" alt="Chef icon" width="200" height="200"/>';
    chefIconContainer.innerHTML+=icon_html;description_html =value2.Description;
    chefNameContainer.innerText = value2.Name;
    chefFollowersContainer.innerText = value2.Followers.toString().concat(' chefs following'); chefCreatedContainer.innerText = 'Recappie chef since '.concat(value2.Created);}); // OLD STUFF WENT HERE
    });

    const username = document.getElementById('username');
    username.addEventListener('keyup', function() { checkUsername(username.value).then(function(value) {const
    usernameCheck = document.getElementById('username_check'); usernameCheck.innerText = value; if (value == 'Username available'){
    usernameCheck
    .setAttribute('class', 'text-success'); s = document.getElementById('username_submit'); s.style.display = 'block';}
     else if (value =='Username taken'){usernameCheck.setAttribute('class','text-danger');s = document.getElementById
     ('username_submit'); s.style.display = 'none';}}); })

  } catch (error) {
    console.error(error);
  }
}


