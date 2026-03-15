document.addEventListener('DOMContentLoaded', () => {
  fetchChef();
});

function insertChefRecappies(recappie_list) {
  for(i = 0; i < recappie_list.length; i++){
    parentElement = document.getElementById('chef_recappies');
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

async function fetchChef() {
  try {
    // Cookie consent banner
    cookieConsent();

    // Get the chef ID from the c parameter
    const url = new URL(window.location.href);
    const chef_id = url.searchParams.get('c');

    // Get the chef icon and place into the HTML
    const chefIconContainer = document.getElementById('chef_icon');

    // Get the container for the chef name and place into the HTML
    const chefNameContainer = document.getElementById('chef_name');

    // Get the chef description and place into the HTML
    const chefDescriptionContainer = document.getElementById('chef_description');

    // Get the chef_follow div
    const chefFollowContainer = document.getElementById('chef_follow');
    follow_html = '<button id="follow_text" class="link-btn" type="submit" onclick="followChef(';
    follow_html += chef_id.toString();
    follow_html += ');">Follow chef</button>';
    chefFollowContainer.innerHTML = follow_html;

    const followText = document.getElementById('follow_text');

    // if following, change the text in the button accordingly
    const follow_status = followStatus(chef_id).then(function(value){if(value=='true'){followText.innerText =
    'Unfollow'};});


    // Once chef ID retrieved, fill in chef details
    chefPromise = getChefDetails(chef_id).then(function(value)
    {icon_html='<img src="';icon_html+=value.Icon;icon_html+='" alt="Chef icon" width="200" height="200"/>';
    chefIconContainer.innerHTML+=icon_html;description_html =
    value.Description;
    chefDescriptionContainer.innerText = description_html; chefNameContainer.innerText = value.Name;}
    );

    // Get the chef's recappies
    recappie_list = getChefRecappies(chef_id).then(function(value){insertChefRecappies(value);});

  } catch (error) {
    console.error(error);
  }
}


