document.addEventListener('DOMContentLoaded', () => {
  fetchRecappie();
});

async function updateRecappieView(recappie_id){
  const path = '/api/updateRecappieViews/'.concat(recappie_id);
  const response = await fetch(path);
  return response.json()
}

function setScore(score){
  for (i = 1; i < score + 1; i++) {
    hatElement = document.getElementById('score_'.concat(i));
    hatElement.setAttribute('src', '/images/recappie_icons/hat3.png');
  }
  for (i = score+1; i < 6; i++){
    hatElement = document.getElementById('score_'.concat(i));
    hatElement.setAttribute('src', '/images/recappie_icons/hat2.png');
  }
  scoreElement = document.getElementById('recappie_rating_score');
  scoreElement.innerText = score.toString();
}

async function fetchRecappie() {
  try {

    (function (d) {
    var f = d.getElementsByTagName('SCRIPT')[0],
      p = d.createElement('SCRIPT');
    p.type = 'text/javascript';
    p.async = true;
    p.src = '//assets.pinterest.com/js/pinit.js';
    f.parentNode.insertBefore(p, f);
  })(document);

    // Get recappie ID from URL param and call API backend
    const url = new URL(window.location.href);
    const recappie_id = url.searchParams.get('r');
    const path = '/api/recappies_new/'.concat(recappie_id);
    const response = await fetch(path);
    const recappie = await response.json();

    // Fill in meta tags
    //const ogtitle = document.getElementById('ogtitle');
    //ogtitle.setAttribute('content', `${recappie.Title}`);
    //const ogdescription = document.getElementById('ogdescription');
    //ogdescription.setAttribute('content', `${recappie.Description}`);
    //const ogimage = document.getElementById('ogimage');
    //ogimage.setAttribute('content', `${recappie.Media}`);
    //const ogurl = document.getElementById('ogurl');
    //ogurl.setAttribute('content', url);

    //console.log(recappie);
    let views = updateRecappieView(recappie_id).then(function(value) {; const views = document
    .getElementById('recappie_views'); views.innerText = value.toString().concat(' views'); });

     favouritesContainer = document.getElementById('recappie_favourites');
     favouritesText = `${recappie.Favourites}`;
     favouritesText += ' favourites';
     favouritesContainer.innerText = favouritesText;

    // Check whether this recappie is already a favourite and if so, set the icon accordingly
    const favouriteIcon = document.getElementById('favourite')
    checkFavourite(recappie_id).then(function(value) {if (value.toString() === 'true') {favouriteIcon.setAttribute('class', 'fa fa-star');}});

    // Add in the recappie rating
    const ratingContainer = document.getElementById('recappie_rating');
    rating = `${recappie.Rating}`.substring(0,3);
    score = parseInt(`${recappie.Rating}`[0]);
    if (rating.length > 1) {
      if (parseInt(rating[2]) >= 5){
        score += 1;
      }
    }
    sp = document.createElement('sp');
    for (i = 1; i <= score; i++){
       img = document.createElement('img');
       img.setAttribute('src', 'images/recappie_icons/hat3.png');
       img.setAttribute('height', '40');
       img.setAttribute('width', '40');
       sp.appendChild(img);
    }
    for (j = score+1; j <=5; j++) {
      img = document.createElement('img');
       img.setAttribute('src', 'images/recappie_icons/hat2.png');
       img.setAttribute('height', '40');
       img.setAttribute('width', '40');
       sp.appendChild(img);
    }
    ratingContainer.appendChild(sp);
    r = document.createElement('p')
    if (rating !== 'null'){
      r.innerText = 'Average rating '.concat(rating);
      ratingContainer.appendChild(r);
    }


    // Also get instructions for that recappie
    const instructions_path = '/api/instructions/'.concat(recappie_id);
    const instructions_response = await fetch(instructions_path);
    const instructions_json = await instructions_response.json();
    const instructionsContainer = document.getElementById('recappie_instructions');
    const altInstructionsContainer = document.getElementById('instructions-carousel');
    const instructions = JSON.parse(instructions_json);
    //console.log(instructions);
    instructions_html = '';
    const instructions_length = Object.keys(instructions).length;
    for (let i = 1; i < ((instructions_length / 2) + 1); i++) {
      instructions_html += '<div class="detail-box"><p id="instruction_';
      instructions_html += i;
      instructions_html += '">';
      if (i <= Object.keys(instructions).length) {
        //instructions_html += instructions[i.toString()];
      }
      else {
        instructions_html += ''
      }
      instructions_html += '</p>';
      if (instructions['media_'.concat(i.toString())] != 'None'){
        if (instructions['media_'.concat(i.toString())].substring(22,24) == 'v_'){
          video_type = 'mp4';
          if (instructions['media_'.concat(i.toString())].slice(-4) == 'webm'){
            video_type = 'webm';
          }
          instructions_html += '<video autoplay muted loop playsinline controls><source src="';
          instructions_html += instructions['media_'.concat(i.toString())];
          instructions_html += '" type="video/'
          instructions_html += video_type;
          instructions_html += '"/></video>';
        }
        else {
          instructions_html += '<img src="';
          instructions_html += instructions['media_'.concat(i.toString())];
          instructions_html += '"/>';
        }
      }
      instructions_html += '</div>';

      alt_div = document.createElement('div');
      alt_div.setAttribute('class', 'detail-box');
      alt_instructions_html = '';
      alt_instructions_html += '<h4>Step '.concat(i.toString());
      alt_instructions_html += ' of '.concat((instructions_length/2).toString());
      alt_instructions_html += '</h4><hr/><p id = "alt_instruction_'
      alt_instructions_html += i.toString();
      alt_instructions_html += '">';
      if (i <= Object.keys(instructions).length) {
        //alt_instructions_html += instructions[i.toString()];
      }
      else {
        alt_instructions_html += ''
      }
      alt_instructions_html += '</p>';
      if (instructions['media_'.concat(i.toString())].toString() != 'None'){
        if (instructions['media_'.concat(i.toString())].substring(22,24) == 'v_'){
          video_type = 'mp4';
          if (instructions['media_'.concat(i.toString())].slice(-4) == 'webm'){
            video_type = 'webm';
          }
          alt_instructions_html += '<video autoplay muted loop playsinline controls><source src="';
          alt_instructions_html += instructions['media_'.concat(i.toString())];
          alt_instructions_html += '" type="video/'
          alt_instructions_html += video_type;
          alt_instructions_html += '"/></video>';
        }
        else {
          alt_instructions_html += '<img src="';
          alt_instructions_html += instructions['media_'.concat(i.toString())];
          alt_instructions_html += '"/>';
        }
      }
      alt_div.innerHTML = alt_instructions_html;
      altInstructionsContainer.appendChild(alt_div);

    }
    instructionsContainer.innerHTML = instructions_html;
    for (let i = 1; i < ((instructions_length / 2) + 1); i++) {
      instruction_text = document.getElementById('instruction_'.concat(i.toString()));
      alt_instruction_text = document.getElementById('alt_instruction_'.concat(i.toString()));
      ins = instructions[i.toString()].replace('&amp;', '&').replace('&#x27;','\'');
      instruction_text.innerText = ins;
      alt_instruction_text.innerText = ins;
    }

    //Instructions carousel
    //$('.owl-carousel').owlCarousel({
    //  animateOut: 'fadeOut',
    //  items: 1,
    //  loop: true,
    //  autoplayHoverPause: false,
    //  autoplay: false,
    //  smartSpeed: 1000,
    //  nav: true,
    //  dots: false,
    //});


    // Ingredients requires
    const ingredients_path = '/api/recappieingredients/'.concat(recappie_id);
    const ingredients_response = await fetch(ingredients_path);
    const ingredients_json = await ingredients_response.json();
    ingredients_length = Object.keys(ingredients_json).length;
    //console.log(ingredients_json);
    const ingredientsContainer = document.getElementById('recappie_ingredients');
    ingredients_json.forEach(ing => {
      entry = document.createElement('P');
      html = `${ing.Amount}${ing.Unit} ${ing.Ingredient}`;
      entry.innerHTML = html;
      ingredientsContainer.appendChild(entry);
    })



    // Icon of the recappie
    const recappieIcon = document.getElementById('recappie_icon');
    const recappie_icon_path = `${recappie.Media}`;
    recappie_icon_html = '<img class="icon-img" src="';
    recappie_icon_html += recappie_icon_path;
    recappie_icon_html += '" alt="recappie icon" width="300" height="300">';
    //recappieIcon.innerHTML += recappie_icon_html;

    // Title of the recappie
    const titleContainer = document.getElementById('recappie_title');
    titleContainer.innerHTML = `<h2><a id="chef_name" style="color: ffffff;" href=\"/chef?c=${recappie.Chef}\"></a></h2><h1 id=\"recappie_title_text\"></h1>`;

    // Workarounds to prevent potential user data being inserted into HTML directly
    const chefNameContainer =  document.getElementById('chef_name');
    chefNameContainer.innerText = `${recappie.Chef_name}`.toString().concat('\'s');
    const titleText = document.getElementById('recappie_title_text');
    const title = `${recappie.Title}`.toString().replace('&amp;', '&').replace('&#x27;','\'');
    titleText.innerText = title;

    // Description of the recappie
    const recappieDescriptionContainer = document.getElementById('recappie_description');
    var description = '<em id="recappie_description_text"></em>';
    recappieDescriptionContainer.innerHTML += description;
    document.getElementById('recappie_description_text').innerText = `${recappie.Description}`.toString().replace('&amp;', '&').replace('&#x27;','\'');

    //Cooking time
    const timeContainer = document.getElementById('recappie_time');
    timeContainer.innerHTML = `Cooking: ${recappie.Time} minutes`;

    // Prep time
    const preptimeContainer = document.getElementById('recappie_preptime');
    preptimeContainer.innerHTML = `Prep: ${recappie.Preptime} minutes`;

    // Total cooking time
    const totaltimeContainer = document.getElementById('recappie_total_time');
    totalTime = parseInt(`${recappie.Time}`) + parseInt(`${recappie.Preptime}`);
    //console.log(totalTime);
    totaltimeContainer.innerHTML = `Total: ${totalTime} minutes`;

    // Deal with server container
    const servesContainer = document.getElementById('recappie_serves');
    servesContainer.innerHTML = 'Serves: '
    servesContainer.innerHTML += `${recappie.Serves}`;

    //recappie difficulty
    const difficultyContainer = document.getElementById('recappie_difficulty');
    difficulty = `${recappie.Difficulty}`;
    difficultyContainer.innerText = 'Difficulty: '.concat(difficulty)
    //difficultyPromise = getDifficultyDetails(difficulty_id).then(function(value) {html = 'Difficulty: ';html += value
    //.Name; difficultyContainer.innerHTML=html;});

    //recappie cuisine
    const cuisineContainer = document.getElementById('recappie_cuisine');
    cuisine = `${recappie.Cuisine}`;
    cuisineContainer.innerText = cuisine;
    //cuisinePromise = getCuisineDetails(cuisine_id).then(function(value) {html = 'Cuisine: '; html += value.Name;
    //cuisineContainer.innerHTML=html;});

    //cuisineContainer.innerHTML = `Cuisine: ${recappie.Cuisine}`;

    //recappie associated meals
    const mealsContainer = document.getElementById('recappie_meals');
    const meals = `${recappie.Meals}`.toString();
    const meal_list = meals.split(',');
    meal_list.forEach(meal => {
      div = document.createElement('div');
      but = document.createElement('button');
      but.setAttribute('type', 'submit');
      but.setAttribute('class', 'meal-btn pricing-btn');
      but.innerText = meal;
      mealsContainer.appendChild(but)
    })
    //mealsContainer.innerText = meals;

    // Listener for date selections to create a calendar event
    const calendarContainer = document.getElementById('date');
    //calendarContainer.addEventListener('blur', function() {createAppointment(calendarContainer.value, recappie_id);});

    // Insert the images for the meal into the carousel
    // Code to retrieve the image URLs for a given recappie
    const imageUrls = `${recappie.Images}`.split(',');
    //console.log(imageUrls);
    imageCarouselContainer = document.getElementById('owl-media-carousel');
    icon_div = document.createElement('div');
    icon_image_html = '<img src="'.concat(recappie_icon_path).concat('"/>');
    icon_div.innerHTML = icon_image_html;
    imageCarouselContainer.appendChild(icon_div);
    //console.log(Object.keys(imageUrls).length);
    if (Object.keys(imageUrls).length > 0 && imageUrls[0] !== "") {
      // Dynamically populate the carousel with images
      for (i=0; i < Object.keys(imageUrls).length; i++) {
        image_div = document.createElement('div')
        //console.log(image_div);
        if (imageUrls[i].substring(22,24) == 'v_'){
          video_type = 'mp4';
          if (imageUrls[i].slice(-4) == 'webm'){
            video_type = 'webm';
          }
          image_html = '<video autoplay muted loop playsinline><source src="';
          image_html += imageUrls[i];
          image_html += '" type="video/'
          image_html += video_type;
          image_html += '"/></video>';
        }
        else {
          image_html = '<img src="'.concat(imageUrls[i]).concat('"/>');
        }
        image_div.innerHTML = image_html;
        imageCarouselContainer.appendChild(image_div);
      }
    }

    // Initialise recappie media carousel
    var $owl_images = $(".owl-carousel-2").owlCarousel({
      animateOut: 'fadeOut',
      items: 1,
      loop: true,
      autoplayHoverPause: false,
      autoplay: true,
      autoplayTimeout: 10000,
      smartSpeed: 5000,
      nav: true,
      dots: false,
      margin: 20,
    });


    // Recappie influence
    const influenceContainer = document.getElementById('recappie_influence');
    if (`${recappie.Influence}` !== 'null') {
      influenceContainer.innerText = `${recappie.Influence}`;
    }


    //Chef details
    const chefContainer = document.getElementById('recappie_chef');

    const chefStoryContainer = document.getElementById('recappie_chef_story');
    const chefIconContainer = document.getElementById('recappie_chef_icon');
    const chefLinkContainer = document.getElementById('recappie_chef_link');

    chef_id = `${recappie.Chef}`;
    chefLinkContainer.setAttribute("href", "/chef?c=".concat(chef_id));

    chefPromise = getChefDetails(chef_id).then(function(value) {chefContainer.innerHTML += value.Name;
    chefStoryContainer.innerText += value.Description;icon_html='<img src="';icon_html+=value
    .Icon;icon_html+='" alt="Chef icon" width="200" height="200"/>';chefIconContainer.innerHTML += icon_html;
    });

    const instructionsSelectorContainer = document.getElementById('instructions_display');
    instructionsSelectorContainer.addEventListener('change', function() {if(instructionsSelectorContainer.checked)
    {altInstructionsContainer.style.display = "block";instructionsContainer.style.display = "none";
    }else {altInstructionsContainer.style.display = "none";instructionsContainer.style.display="block";}});

    // Get the last 5 reviews for the recappie and insert into the review carousel
    const reviews = `${recappie.Reviews}`;
    const reviewsContainer = document.getElementById('reviews-carousel');
    for (i = 1; i < parseInt(reviews) + 1; i++){
      key = 'review_'.concat(i.toString());
      score = parseInt(recappie[key]['Score']);
      r = document.createElement('div');
      r.setAttribute('class', 'detail-box')
      c = document.createElement('h4')
      c.innerText = recappie[key]['Chef'];
      icon = document.createElement('img');
      icon.setAttribute('src', recappie[key]['Icon']);
      icon.setAttribute('height', '60');
      icon.setAttribute('width', '60');
      b = document.createElement('br');
      b2 = document.createElement('br');
      sp = document.createElement('span');
      for (j = 1; j <= score; j++){
        im = document.createElement('img');
        im.setAttribute('src', 'images/recappie_icons/hat3.png');
        im.setAttribute('height', '20');
        im.setAttribute('width', '20');
        sp.appendChild(im);
      }
      for (k = score + 1; k <= 5; k++){
        im = document.createElement('img');
        im.setAttribute('src', 'images/recappie_icons/hat2.png');
        im.setAttribute('height', '20');
        im.setAttribute('width', '20');
        sp.appendChild(im);
      }
      h = document.createElement('hr')
      p = document.createElement('em');
      p.innerText = recappie[key]['Review'];
      r.appendChild(c);
      r.appendChild(icon);
      r.appendChild(b);
      r.appendChild(b2);
      r.appendChild(sp);
      r.appendChild(h);
      r.appendChild(p);
      reviewsContainer.appendChild(r);
    }


    // Initialise recappie reviews carousel
    var $owl_reviews = $(".owl-carousel-3").owlCarousel({
      animateOut: 'fadeOut',
      items: 1,
      loop: true,
      autoplayHoverPause: true,
      autoplay: true,
      smartSpeed: 3000,
      nav: false,
      dots: true,
    });

  } catch (error) {
    console.error(error);
  }
}


