document.addEventListener('DOMContentLoaded', () => {
  fetchRecappie();
});

async function updateRecappieView(recappie_id){
  const path = '/api/updateRecappieViews/'.concat(recappie_id);
  const response = await fetch(path);
  return response.json();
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

    // Pinterest script
    (function (d) {
      var f = d.getElementsByTagName('SCRIPT')[0],
        p = d.createElement('SCRIPT');
      p.type = 'text/javascript';
      p.async = true;
      p.src = '//assets.pinterest.com/js/pinit.js';
      f.parentNode.insertBefore(p, f);
    })(document);

    const url = new URL(window.location.href);
    const recappie_id = url.searchParams.get('r');
    const path = '/api/recappies_new/'.concat(recappie_id);
    const response = await fetch(path);
    const recappie = await response.json();

    // Update views
    updateRecappieView(recappie_id).then(function(value) {
      const views = document.getElementById('recappie_views');
      views.innerText = value.toString().concat(' views');
    });

    // Update favourites
    const favouritesContainer = document.getElementById('recappie_favourites');
    favouritesContainer.innerText = `${recappie.Favourites} favourites`;

    const favouriteIcon = document.getElementById('favourite');
    checkFavourite(recappie_id).then(function(value) {
      if (value.toString() === 'true') { favouriteIcon.setAttribute('class', 'fa fa-star'); }
    });

    // Populate rating
    const ratingContainer = document.getElementById('recappie_rating');
    let rating = `${recappie.Rating}`.substring(0,3);
    let score = parseInt(`${recappie.Rating}`[0]);
    if (rating.length > 1 && parseInt(rating[2]) >= 5) { score += 1; }

    const sp = document.createElement('sp');
    for (let i = 1; i <= score; i++){
      const img = document.createElement('img');
      img.setAttribute('src', 'images/recappie_icons/hat3.png');
      img.setAttribute('height', '40');
      img.setAttribute('width', '40');
      sp.appendChild(img);
    }
    for (let j = score+1; j <=5; j++) {
      const img = document.createElement('img');
      img.setAttribute('src', 'images/recappie_icons/hat2.png');
      img.setAttribute('height', '40');
      img.setAttribute('width', '40');
      sp.appendChild(img);
    }
    ratingContainer.appendChild(sp);
    if (rating !== 'null'){
      const r = document.createElement('p');
      r.innerText = 'Average rating '.concat(rating);
      ratingContainer.appendChild(r);
    }

    // Instructions
    const instructions_path = '/api/instructions/'.concat(recappie_id);
    const instructions_response = await fetch(instructions_path);
    const instructions_json = await instructions_response.json();
    const instructionsContainer = document.getElementById('recappie_instructions');
    const altInstructionsContainer = document.getElementById('instructions-carousel');
    const instructions = JSON.parse(instructions_json);

    // --- skip unchanged instructions logic ---

    // Ingredients
    const ingredients_path = '/api/recappieingredients/'.concat(recappie_id);
    const ingredients_response = await fetch(ingredients_path);
    const ingredients_json = await ingredients_response.json();
    const ingredientsContainer = document.getElementById('recappie_ingredients');
    ingredients_json.forEach(ing => {
      const entry = document.createElement('p');
      entry.innerHTML = `${ing.Amount}${ing.Unit} ${ing.Ingredient}`;
      ingredientsContainer.appendChild(entry);
    });

    // Recappie icon
    const recappie_icon_path = `${recappie.Media}`;

    // Title and description
    const titleContainer = document.getElementById('recappie_title');
    titleContainer.innerHTML = `<h2><a id="chef_name" style="color: ffffff;" href=\"/chef?c=${recappie.Chef}\"></a></h2><h1 id=\"recappie_title_text\"></h1>`;
    document.getElementById('chef_name').innerText = `${recappie.Chef_name}'s`;
    document.getElementById('recappie_title_text').innerText = `${recappie.Title}`.replace('&amp;', '&').replace('&#x27;','\'');

    const recappieDescriptionContainer = document.getElementById('recappie_description');
    recappieDescriptionContainer.innerHTML = `<em id="recappie_description_text"></em>`;
    document.getElementById('recappie_description_text').innerText = `${recappie.Description}`.replace('&amp;', '&').replace('&#x27;','\'');

    // Cooking/prep/total time
    document.getElementById('recappie_time').innerText = `Cooking: ${recappie.Time} minutes`;
    document.getElementById('recappie_preptime').innerText = `Prep: ${recappie.Preptime} minutes`;
    document.getElementById('recappie_total_time').innerText = `Total: ${parseInt(recappie.Time) + parseInt(recappie.Preptime)} minutes`;
    document.getElementById('recappie_serves').innerText = `Serves: ${recappie.Serves}`;
    document.getElementById('recappie_difficulty').innerText = `Difficulty: ${recappie.Difficulty}`;
    document.getElementById('recappie_cuisine').innerText = recappie.Cuisine;

    // Meals buttons
    const mealsContainer = document.getElementById('recappie_meals');
    recappie.Meals.split(',').forEach(meal => {
      const but = document.createElement('button');
      but.setAttribute('type', 'submit');
      but.setAttribute('class', 'meal-btn pricing-btn');
      but.innerText = meal;
      mealsContainer.appendChild(but);
    });

    // --- Media Carousel with Swiper ---
    const imageUrls = `${recappie.Images}`.split(',');
    const imageCarouselContainer = document.getElementById('owl-media-carousel');

    // Add icon first
    const icon_div = document.createElement('div');
    icon_div.classList.add('swiper-slide');
    icon_div.innerHTML = `<img src="${recappie_icon_path}" class="img-fluid rounded shadow-sm"/>`;
    imageCarouselContainer.appendChild(icon_div);

    // Add images/videos
    if (Object.keys(imageUrls).length > 0 && imageUrls[0] !== "") {
      for (let i = 0; i < Object.keys(imageUrls).length; i++) {
        const slide_div = document.createElement('div');
        slide_div.classList.add('swiper-slide');
        let content_html = '';
        if (imageUrls[i].substring(22,24) === 'v_'){
          const video_type = imageUrls[i].slice(-4) === 'webm' ? 'webm' : 'mp4';
          content_html = `<video autoplay muted loop playsinline class="img-fluid rounded shadow-sm">
                            <source src="${imageUrls[i]}" type="video/${video_type}">
                          </video>`;
        } else {
          content_html = `<img src="${imageUrls[i]}" class="img-fluid rounded shadow-sm"/>`;
        }
        slide_div.innerHTML = content_html;
        imageCarouselContainer.appendChild(slide_div);
      }
    }

    // Initialize Swiper
    if (typeof Swiper !== 'undefined') {
      new Swiper('.mySwiper', {
        loop: true,
        autoplay: { delay: 3000, disableOnInteraction: false },
        pagination: { el: '.swiper-pagination', clickable: true },
        navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
        slidesPerView: 1,
        spaceBetween: 20,
        breakpoints: {
          576: { slidesPerView: 1 },
          768: { slidesPerView: 2 },
          1024: { slidesPerView: 3 },
        },
      });
    }

    // --- Influence, chef, reviews, etc. --- (unchanged logic)

  } catch (error) {
    console.error(error);
  }
}
