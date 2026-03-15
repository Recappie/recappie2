document.addEventListener('DOMContentLoaded', () => {
  fetchRecappie();
});

function showUpload() {
  iconElement = document.getElementById('icon_upload_button');
  iconElement.removeAttribute('hidden');
}

function makeEditable(instruction_id) {
  instruction_id.setAttribute("contenteditable", "true");


}

//    const instruction1Container = document.getElementById('instruction_1');
//    instruction1Container.addEventListener('blur', function() { updateInstructions(`${recappie.ID}`, 1,
//    instruction1Container.innerText); });

function addInstructionElement(i, instruction, instruction_media, recappie_id, last) {
  const instructionsContainer = document.getElementById('recappie_instructions');
  let div = document.createElement("div");
  div.setAttribute('class', 'detail-box');
  html = '<h4>Step ';
  html += i.toString();
  html += '</h4><hr/>';
  if (last == 'true'){
    html += '<textarea placeholder="Add next instruction. Multiple lines will be split into multiple instructions" id="instruction_';
  }
  else {
    html += '<h4 id="instruction_';
  }
  html += i.toString();
  html += '">';
  html += instruction;
  if (last == 'true'){
    html += '</textarea>';
  }
  else {
    html += '</h4>';
  }
  html +='<div class="text-success" id="instruction_update_';
  html += i.toString();
  html += '"></div>';
  if (instruction_media != 'None'){
    if(instruction_media.substring(22,24) == 'v_'){
      video_type = 'mp4';
      if (instruction_media.slice(-4) == 'webm'){
            video_type = 'webm';
          }
      html += '<video autoplay muted loop controls><source src="';
      html += instruction_media.toString();
      html += '" type="video/'
      html += video_type;
      html += '"/></video>';
    }
    else{
      html += '<img src="';
      html += instruction_media.toString();
      html += '"/>';
    }

  }
  div.innerHTML = html;
  instructionsContainer.appendChild(div);
  instruction_text = document.getElementById('instruction_'.concat(i.toString()));
  instruction_text.innerText = instruction.replace('&amp;', '&').replace('&#x27;','\'');
  if(last != 'true') {
    reload_url = '/editrecappie?r='.concat(recappie_id);
    //console.log(reload_url);
    div2 = document.createElement("div");
    id = 'instruction_'.concat(i.toString());
    html2 = '<button class="link-btn pricing-btn" type="Submit" onclick="makeEditable(';
    html2 += id;
    html2 += ');">Edit</button><button class="link-btn pricing-btn" type="Submit" onclick="assignInstructionMedia(';
    html2 += i.toString();
    html2 += ',\'None\');">Delete Instruction Media</button>';
    html2 += '<button class="link-btn pricing-btn" type="Submit" onclick="deleteInstruction(';
    html2 += recappie_id;
    html2 += ',';
    html2 += i.toString();
    html2 += ');window.location.replace(\'';
    html2 += reload_url;
    html2 += '\');">Delete Instruction</button>';
    div2.innerHTML = html2;
    instructionsContainer.appendChild(div2);
  }
  else {
    id = 'instruction_'.concat(i.toString());
    instruction = document.getElementById(id);
    instruction.setAttribute("contenteditable", "true");

  }
  if (last == 'true'){
    document.getElementById('instruction_'.concat(i.toString())).addEventListener('blur', function() {
    updateInstructions(recappie_id, parseInt(i), document.getElementById('instruction_'.concat(i.toString())).value)
    .then(function
  (value){if(value==1){document.getElementById('instruction_update_'.concat(i.toString())).innerText='Instruction updated'; setTimeout(function(){document.getElementById('instruction_update_'.concat(i.toString())).innerText=""},3000);}
   });})
  }
  else{
    document.getElementById('instruction_'.concat(i.toString())).addEventListener('blur', function() {
    updateInstructions(recappie_id, parseInt(i), document.getElementById('instruction_'.concat(i.toString())).innerText).then(function
  (value){if(value==1){document.getElementById('instruction_update_'.concat(i.toString())).innerText='Instruction updated'; setTimeout(function(){document.getElementById('instruction_update_'.concat(i.toString())).innerText=""},3000);}
   });})
  }
  }


async function fetchRecappie() {
  try {
    cookieConsent();
    // Get the id of the recappie we are working with and its details
    const url = new URL(window.location.href);
    const recappie_id = url.searchParams.get('r');
    const path = '/api/recappies_new/'.concat(recappie_id);
    const response = await fetch(path);
    const recappie = await response.json();
    //console.log(recappie);
    const reload_url = '/editrecappie?r='.concat(recappie_id.toString());
    //console.log(reload_url);

    const msg = url.searchParams.get('msg');

    if (msg == '0') {
      alert('Media upload successful');
    }
    if (msg == '1') {
      alert('Not a supported image or video file');
    }
    if (msg == '2'){
      alert('File too big!');
    }

    // Get all of the ingredients / units and cuisines from the database to populate the relevant datalist elements
    const ingredientsDatalist = document.getElementById('ingredients');
    const unitsDatalist = document.getElementById('units');
    const cuisineDatalist = document.getElementById('cuisine_list');
    database_ingredients = getAllIngredients().then(function(value) {for(i = 0; i<value.length; i++)
    {o = document.createElement('option'); o.setAttribute('value', value[i]); ingredientsDatalist.appendChild(o);}});

    database_units = getAllUnits().then(function(value) {for(i=0; i<value.length; i++){o = document.createElement
    ('option'); o.setAttribute('value', value[i]); unitsDatalist.appendChild(o);
    }});

    database_cuisine = getAllCuisine().then(function(value) {for (i=0; i<value.length; i++){o = document
    .createElement('option'); o.setAttribute('value', value[i]); cuisineDatalist.appendChild(o);}});

    // Get the update icon if it's an existing recappie
    const iconElement = document.getElementById('recappie_icon');
    iconElement.setAttribute('src', `${recappie.Media}`)

    // Check that this chef is the same as the chef from the recappie...
    //chef_idPromise = getChefId().then(function(value) { if(value != `${recappie.Chef}`) {window.location.replace
    //('/cookbook');} });

    // Get the title element and add the current recappie
    const titleContainer = document.getElementById('recappie_title');
    title = `${recappie.Title}`.concat(' ').replace('&amp;', '&').replace('&#x27;','\'');;
    titleContainer.innerText = title;
    // Add event listener to detect changes to the title and update the database
    titleContainer.addEventListener('blur', function() { updateRecappieTitle(`${recappie.ID}`,
    titleContainer
    .innerText)
    });
    const pencil = document.createElement('i');
    pencil.setAttribute('class', 'fa fa-pencil');
    pencil.setAttribute('aria-hidden', 'true');
    titleContainer.appendChild(pencil);

    // Get the description container and add the current recappie
    const descriptionContainer = document.getElementById('recappie_description');
    descriptionContainer.innerText = `${recappie.Description}`;
    // Add event listener to detect changes to description and update the database
    descriptionContainer.addEventListener('blur', function() { updateRecappieDescription(`${recappie.ID}`,
    descriptionContainer.innerText).then(function(value){if(value==1){document.getElementById('description_update')
    .innerText='Description updated'; setTimeout(function(){document.getElementById('description_update')
    .innerText=""},3000);
    }})});

    // Get the Instructions container and current instructions from the database
    // Also get instructions for that recappie
    const instructionsContainer = document.getElementById('recappie_instructions');
    const instructions_path = '/api/instructions/'.concat(recappie_id);
    const instructions_response = await fetch(instructions_path);
    const instructions_json = await instructions_response.json();
    const instructions = JSON.parse(instructions_json);
    const instructions_length = (Object.keys(instructions).length / 2);
    for (let i = 1; i < ((instructions_length) + 1); i++) {
      instruction_media = instructions['media_'.concat(i.toString())];
      instruction = instructions[i.toString()];
      if (!instruction_media) {
        instruction_media = 'None';
      }
      addInstructionElement(i, instruction, instruction_media, `${recappie.ID}`, 'false');
    }
    addInstructionElement(((instructions_length) + 1), '', 'None', `${recappie.ID}`,
    'true');

    b = document.createElement('div');
    b.innerHTML = '<br><br><button class="section-btn pricing-btn" onclick="window.location.replace(\''.concat(reload_url).concat('\')">+</button>');
    instructionsContainer.appendChild(b);



    // Get the current ingredients from the database
    const ingredients_path = '/api/recappieingredients/'.concat(recappie_id);
    const ingredients_response = await fetch(ingredients_path);
    const ingredients_json = await ingredients_response.json();
    ingredients_length = Object.keys(ingredients_json).length;
    const ingredientsContainer = document.getElementById('recappie_ingredients');
    for (let i = 1; i < ingredients_length + 1; i++) {
      element = document.createElement('tr');
      html = '<td><input class="form-control-ingredients" id="ingredient_'.concat(i.toString());
      html += '_amount" value="'
      html += `${ingredients_json[i-1].Amount}`;
      html += '"></input></td><td><input list="units" class="form-control-ingredients" id="ingredient_'.concat(i.toString());
      html += '_unit" value="';
      html += `${ingredients_json[i-1].Unit}`;
      html += '"></input></td><td><input list="ingredients" class="form-control-ingredients" id="ingredient_'.concat(i.toString());
      html += '" value="';
      html += `${ingredients_json[i-1].Ingredient}`;
      html += '"></input></td><button class="section-btn pricing-btn-ingredient" onclick="deleteIngredient(';
      html += recappie_id
      html += ',';
      html += i.toString();
      html += ');window.location.replace(\'';
      html += reload_url;
      html += '\')">-</button>';
      element.innerHTML = html;
      ingredientsContainer.appendChild(element);

      // Get amount container and set event listener
      document.getElementById('ingredient_'.concat(i.toString()).concat('_amount')).addEventListener('blur', function()
      {updateIngredients(`${recappie.ID}`, i, 'a', document.getElementById('ingredient_'.concat(i.toString()).concat
      ('_amount')).value);});
      // Get unit container and set event listener
      document.getElementById('ingredient_'.concat(i.toString()).concat('_unit')).addEventListener('blur', function()
      {updateIngredients(`${recappie.ID}`, i, 'u', document.getElementById('ingredient_'.concat(i.toString()).concat
      ('_unit')).value);});
      // Get ingredient container and set event listener
      document.getElementById('ingredient_'.concat(i.toString())).addEventListener('blur', function() {updateIngredients(`${recappie.ID}`, i, 'i',
      document.getElementById('ingredient_'.concat(i.toString())).value);});
    }
    // Add next one...
    element = document.createElement('tr');
    new_ing_id = (ingredients_length + 1).toString()
    html = '<td><input class="form-control-ingredients" id="ingredient_'.concat(new_ing_id);
    html += '_amount" placeholder="amount..."></input></td><td><input class="form-control-ingredients" list="units" id="ingredient_'.concat
    (new_ing_id);
    html += '_unit" placeholder="unit..."></input></td><td><input class="form-control-ingredients" list="ingredients" id="ingredient_'.concat
    (new_ing_id);
    html += '" placeholder="ingredient..."></input></td><p><button class="link-btn pricing-btn-ingredient" onclick="window.location.replace(\'';
    html += reload_url;
    html += '\')">+</button></p>';
    element.innerHTML = html;
    ingredientsContainer.appendChild(element);


    document.getElementById('ingredient_'.concat(new_ing_id).concat('_amount')).addEventListener('blur', function()
    {updateIngredients(`${recappie.ID}`, new_ing_id, 'a', document.getElementById('ingredient_'.concat(new_ing_id)
    .concat('_amount')).value)});

    document.getElementById('ingredient_'.concat(new_ing_id).concat('_unit')).addEventListener('blur', function()
    {updateIngredients(`${recappie.ID}`, new_ing_id, 'u', document.getElementById('ingredient_'.concat(new_ing_id)
    .concat('_unit')).value)});

    document.getElementById('ingredient_'.concat(new_ing_id)).addEventListener('blur', function()
    {updateIngredients(`${recappie.ID}`, new_ing_id, 'i', document.getElementById('ingredient_'.concat(new_ing_id))
    .value)});



    // Add event listener for 'serves' component and send to updateServes function
    const servesContainer = document.getElementById('recappie_serves');
    const currentRecappieServes = `${recappie.Serves}`;
    if (currentRecappieServes) {
      servesContainer.setAttribute('value', currentRecappieServes);
    }
    servesContainer.addEventListener('blur', function() {updateServes(`${recappie.ID}`, servesContainer.value.toString()
    );});

    // Add event listener for the time and send to updateTime function
    const timeContainer = document.getElementById('recappie_time');
    const currentRecappieTime = `${recappie.Time}`;
    if (currentRecappieTime) {
      timeContainer.setAttribute('value', currentRecappieTime);
    }
    timeContainer.addEventListener('blur', function() { updateTime(`${recappie.ID}`,timeContainer.value.toString(),
    'time');});
    const preptimeContainer = document.getElementById('recappie_preptime');
    const currentRecappiePreptime = `${recappie.Preptime}`;
    if(currentRecappiePreptime) {
      preptimeContainer.setAttribute('value', currentRecappiePreptime);
    }
    preptimeContainer.addEventListener('blur', function() {updateTime(`${recappie.ID}`, preptimeContainer.value
    .toString(), 'preptime');});

    // Add event listener for difficulty and send to updateDifficulty function
    const difficultyContainer = document.getElementById('recappie_difficulty');
    const currentRecappieDifficulty = `${recappie.Difficulty_ID}`;
    if (currentRecappieDifficulty) {
      difficultyContainer.value = currentRecappieDifficulty;
    }
    difficultyContainer.addEventListener('blur', function() { updateDifficulty(`${recappie.ID}`, difficultyContainer
    .value)});

    // Add event listener for cuisine and send to updateCuisine function
    const cuisineContainer = document.getElementById('recappie_cuisine');
    const currentRecappieCuisineId = `${recappie.Cuisine_id}`;
    if (currentRecappieCuisineId !== null) {
      cuisinePromise = getCuisineDetails(currentRecappieCuisineId).then(function(value) {if (value)
    {cuisineContainer.setAttribute
    ('value',value.Name);} else { cuisineContainer.setAttribute('value', 'Enter cuisine'); } });
      cuisineContainer.addEventListener('blur', function() { updateCuisine(`${recappie.ID}`, cuisineContainer.value)
    });
    }

    // Add event listeners for the meal checkboxes
    const meals = `${recappie.Meals}`;
    const breakfast = document.getElementById('breakfast');
    if (meals.includes('Breakfast')) {
      breakfast.setAttribute('checked', true);
    }
    breakfast.addEventListener('change', function() { if (breakfast.checked) {updateMealAssociation(recappie_id, 1,
    'addmealindex');}
    else
     {
    updateMealAssociation(recappie_id, 1, 'removemealindex');} });
    const brunch = document.getElementById('brunch');
    if (meals.includes('Brunch')) {
      brunch.setAttribute('checked', true);
    }
    brunch.addEventListener('change', function() { if(brunch.checked) {updateMealAssociation(recappie_id, 2, 'addmealindex');}
    else {updateMealAssociation(recappie_id, 2, 'removemealindex');}});
    const lunch = document.getElementById('lunch');
    if (meals.includes('Lunch')) {
      lunch.setAttribute('checked', true);
    }
    lunch.addEventListener('change', function() { if (lunch.checked) { updateMealAssociation(recappie_id, 3, 'addmealindex');}
    else {updateMealAssociation(recappie_id, 3, 'removemealindex');}});
    const dinner = document.getElementById('dinner');
    if (meals.includes('Dinner')) {
      dinner.setAttribute('checked', true);
    }
    dinner.addEventListener('change', function() { if (dinner.checked) { updateMealAssociation(recappie_id, 4, 'addmealindex');}
    else { updateMealAssociation(recappie_id, 4, 'removemealindex');}
    });
    const snack = document.getElementById('snack');
    if (meals.includes('Snack')) {
      snack.setAttribute('checked', true);
    }
    snack.addEventListener('change', function() { if (snack.selected) { updateMealAssociation(recappie_id, 5, 'addmealindex');}
    else { updateMealAssociation(recappie_id, 5, 'removemealindex');}
    });

    // Modify the form action attribute to include the recappie_id
    const mediaFormContainer = document.getElementById('media_form');
    const formActionUrl = '/api/uploadrecappiemedia/'.concat(recappie_id.toString());
    mediaFormContainer.setAttribute('action', formActionUrl);

    // Handle showing the button to upload a new recappie icon
    //iconInputContainer = document.getElementById('icon_upload');
    //iconInputContainer.addEventListener('onClick', showUpload())
    // Set the form action URL correctly
    const iconFormContainer = document.getElementById('icon_form');
    const iconFormActionUrl = '/api/changerecappieicon/'.concat(recappie_id.toString());
    iconFormContainer.setAttribute('action', iconFormActionUrl);

    // Code to retrieve the image URLs for a given recappie
    const imageUrls = `${recappie.Images}`.split(',');
    const imageContainer = document.getElementById('recappie_media');
    if (`${recappie.Images}` != '') {
      for (i=0; i < Object.keys(imageUrls).length; i++) {
        //console.log('Dynamically adding an image');
        if(imageUrls[i].substring(22,24) == 'v_'){
          video_type = 'mp4';
          if (imageUrls[i].slice(-4) == 'webm'){
            video_type = 'webm';
          }
          video = document.createElement('video');
          video.setAttribute('autoplay', 'true');
          video.setAttribute('muted', 'true');
          video.setAttribute('loop', 'true');
          video.setAttribute('controls', 'true');
          html = '<source src="';
          html += imageUrls[i];
          html += '" type="video/'
          html += video_type
          html += '"></video>';
          video.innerHTML = html;
          imageContainer.appendChild(video);
          //console.log(video);
        }
        else {
          img = document.createElement('img');
          img.src = imageUrls[i];
          img.setAttribute('height', '300');
          img.setAttribute('width', '300');
          imageContainer.appendChild(img);
        }
        deleteButton = document.createElement('div');
        button_html = '<br><button class="delete-btn pricing-btn" type="Submit" onclick="deleteMedia(\''.concat
       (recappie_id.toString());
        button_html += '\',\''.concat(imageUrls[i]);
        button_html += '\');">Delete media</button><br>';
        button_html += '<label for="assign_media">Assign media to an instruction:</label><select name="instruction_media" id="instruction_media_';
        button_html += (i+1).toString();
        button_html += '"><option value="null"></option>';
        for (j = 1; j < (instructions_length + 1); j++) {
          button_html += '<option value="'.concat(imageUrls[i]).concat('">').concat(j.toString()).concat('</option>');
        }
        button_html += '</select><hr/>';
        deleteButton.innerHTML = button_html;
        imageContainer.appendChild(deleteButton);
        document.getElementById('instruction_media_'.concat((i+1).toString())).addEventListener('change', function()
        {assignInstructionMedia(this.options[this.selectedIndex].text, this.value);});

      }
    }

    influence = `${recappie.Influence}`.toString();
    // Get the influence container and add relevant HTML
    const influenceContainer = document.getElementById('recappie_influence');
    if (influence !== 'null') {
      influenceContainer.innerText = influence;
    }
    influenceContainer.addEventListener('blur', function() { updateInfluence(recappie_id,influenceContainer.innerText
    ).then(function(value){if(value==1){document.getElementById('influence_update').innerText="Influence updated";setTimeout(function(){document.getElementById('influence_update').innerText=""},3000);}})
    });

    // Detect an icon change and auto-submit form
    recappie_icon_input = document.getElementById('new_icon');
    recappie_icon_input.addEventListener('change', function() { iconFormContainer.submit(); });

    // Detect a change to media and auto-submit form
    recappie_media_input = document.getElementById('new_media');
    recappie_media_input.addEventListener('change', function() {mediaFormContainer.submit();});

  } catch (error) {
    console.error(error);
  }
}