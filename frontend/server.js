const axios = require('axios');
const express = require('express');
const { check, validationResult } = require('express-validator');
const { exec } = require('child_process');
const multer = require("multer");
const upload = multer({ dest: 'images/'});
const sharp = require('sharp');
const fs = require('fs');
const ics = require('ics');
const ical = require('node-ical');
const validator = require('validator');
var cookieParser = require('cookie-parser');
const winston = require('winston');
const http = require('http');
const WebSocket = require('ws');
//const cookieConsent = require('cookieconsent');

const app = express();
const PORT = process.env.PORT || 80;


app.use(express.static('public'));

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function sendWsMessage(message){
  const server = http.createServer(app);
  const wss = new WebSocket.Server({ server });
  server.listen(8443, function () {
    console.log('WS Server is listening on port 8443');
  });
  wss.on('connection', function connection(ws) {
    ws.send(JSON.stringify({type: 'notification', message: message}))

  });
  await delay(400);
  server.close();
};

// Configure Winston logger
const logger = winston.createLogger({
  transports: [
    new winston.transports.Console(), // Log to console
    new winston.transports.File({ filename: 'node-recappie.log' }) // Log to a file
  ],
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.simple()
  )
});

// Middleware to log requests
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

var bodyParser = require('body-parser')
app.use( bodyParser.json() );       // to support JSON-encoded bodies
app.use(bodyParser.urlencoded({     // to support URL-encoded bodies
  extended: true
}));

app.use(express.json());       // to support JSON-encoded bodies
app.use(express.urlencoded()); // to support URL-encoded bodies

// need cookieParser middleware before we can do anything with cookies
app.use(cookieParser());


// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something went wrong!');
});

app.get('/index', (req, res) => {
  if (req.cookies.recappie) {
    res.redirect('/cookbook');
  }
  res.sendFile(__dirname + '/public/index.html');
});

app.get('/recappies', (req,res) => {
  res.sendFile(__dirname + '/public/recappies.html');
});

app.get('/api/recappies_new/:recappie_id', async (req, res) => {
  try {
    path = 'http://localhost:8000/recappies_new/'.concat(req.params.recappie_id);
    const response = await axios.get(path);
    res.json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/signup', (req, res) => {
  if (req.cookies.recappie) {
    res.redirect('/cookbook');
  }
  res.sendFile(__dirname + '/public/signup.html');
});

app.post('/signup', [
 // Express validator checks
 check('username').notEmpty().withMessage('Username is required'),
 check('email').isEmail().withMessage('Invalid email address'),
 check('password').isLength({ min: 8}).withMessage('Length must be at least 8 characters'),
 check('confirm_password').custom((value, {req}) => {
   if (value !== req.body.password) {
     throw new Error('Passwords do not match')
   }
   return true;
 }),
],
async(req,res) => {
  // Validate input
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Simple error handling back to signup page
    var extractedErrors = [];
    errors.array().map(err => extractedErrors.push(err.msg));
    msg = extractedErrors[0];
    if (msg.includes("Passwords")) {
      return res.redirect('/passwordreset?errors=3');
    }
    else {
      return res.redirect('/passwordreset?errors=1');
    }
  }
  // Process signup logic
   try {
     const response = await axios.post('http://localhost:8000/addchef', {
     'email': validator.escape(req.body.email),
     'username': validator.escape(req.body.username),
     'password': validator.escape(req.body.password)
    }, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  res.redirect('/login?msg=1');
  } catch(error) {
    res.redirect('/signup?errors=2');
  }
})

// Verify an account
app.get('/verify/:code', async(req,res) => {
  code = req.params.code;
  const response = await axios.get('http://localhost:8000/verify/'.concat(code));
  res.redirect('/login?msg=3');
});

// Reset the password of an unauthenticated account
app.get('/api/resetpassword/:email', async(req,res) => {
  email = req.params.email
  //console.log('Resetting password for: '.concat(email));

  const response = await axios.get('http://localhost:8000/requestpasswordreset/'.concat(email));
  res.json(response.data);
  return;
});

// Route to allow an unauthenticated chef to change their password
app.get('/requestpasswordreset', (req,res) => {
  res.sendFile(__dirname + '/public/requestpasswordreset.html')
});

// Route that changes a users password
app.post('/requestpasswordreset', [
 // Express validator checks
 check('password').isLength({ min: 8}).withMessage('Length must be at least 8 characters'),
 check('confirm_password').custom((value, {req}) => {
   if (value !== req.body.password) {
     throw new Error('Passwords do not match')
   }
   return 1;
 }),
],
async(req,res) => {
  // Code
  code = req.body.code;
  // Validate input
  const errors = validationResult(req);
  //console.log(errors);
  if (!errors.isEmpty()) {
    // Simple error handling back to password reset page
    var extractedErrors = [];
    errors.array().map(err => extractedErrors.push(err.msg));
    msg = extractedErrors[0];
    if (msg.includes("Passwords")) {
      return res.redirect('/requestpasswordreset?errors=3&code='.concat(code));
    }
    else if (msg.includes('Length')) {
      return res.redirect('/requestpasswordreset?errors=2&code='.concat(code));
    }
    else {
      return res.redirect('/requestpasswordreset?errors=1&code='.concat(code));
    }

  }
  // Password reset logic
   try {
   path = 'http://localhost:8000/unauthpasswordreset/'.concat(code);
     const response = await axios.post(path, {
     'password': req.body.password
    }, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  });
  if(response.data === 'Failure'){
    res.redirect('/requestpasswordreset?errors=4&code='.concat(code));
  }
  else {
    res.redirect('/login');
  }
  } catch(error) {
    res.redirect('/cookbook');
  }
})

// Terms and conditions
// Authentication routes
app.get('/terms', (req, res) => {
  res.sendFile(__dirname + '/public/terms.html');
});

// Get help
app.get('/help', (req, res) => {
  res.sendFile(__dirname + '/public/help.html');
});

// Authentication routes
app.get('/login', (req, res) => {
  res.sendFile(__dirname + '/public/login.html');
});

// Authentication routes
app.get('/forgotpassword', (req, res) => {
  res.sendFile(__dirname + '/public/forgotpassword.html');
});

app.get('/api/updateRecappieViews/:recappie_id', async(req,res) => {
  try {
    recappie_id = req.params.recappie_id;
    const response = await axios.get('http://localhost:8000/updaterecappieviews/'.concat(recappie_id))
    res.json(response.data);
  } catch(error){
    res.json('')
  }
});


app.get('/api/getAllIngredients/', async(req,res) => {
  try {
    const response = await axios.get('http://localhost:8000/getallingredients');
    res.json(response.data);
  } catch(error) {
    res.json('')
  }
})

app.get('/api/getAllUnits/', async(req,res) => {
  try {
    const response = await axios.get('http://localhost:8000/getallunits');
    res.json(response.data);
  } catch(error) {
    res.json('')
  }
})

app.get('/api/getAllCuisine/', async(req,res) => {
  try {
    const response = await axios.get('http://localhost:8000/getallcuisine');
    res.json(response.data);
  } catch(error) {
    res.json('')
  }
})


// Allow for getting a token
app.post('/token', async(req,res) => {
  try {
    const response = await axios.post('http://localhost:8000/token', {
       'username': req.body.username.toLowerCase(),
       'password': req.body.password
    }, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }});
    if(response['data']['access_token'] === undefined){
      res.redirect('/login?v=false')
      return
    }
    cookie_value = response['data']['access_token'].toString();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30);
    res.cookie('recappie', cookie_value, {expires: expiryDate, sameSite: 'strict'});
    res.redirect('/cookbook');
    } catch(error) {
      res.redirect('/login.html?msg=2');
    }
  });

app.post('/api/addchef', async(req,res) => {
  try {
    if (req.body.password != req.body.confirm_password) {
      res.json('')
    }
    const response = await axios.post('http://localhost:8000/addchef', {
      'email': validator.escape(req.body.email),
      'username': validator.escape(req.body.username),
      'password': validator.escape(req.body.password)
    }, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  res.redirect('/login');
  } catch(error) {
    res.redirect('/signup');
  }
  });

app.get('/logout', (req, res) => {
  res.clearCookie('recappie');
  res.redirect('/');
});

// Get chef (unprotected) details provided a chef ID (returns ID, name, icon description)
app.get('/api/chefs/:chef_id', async (req, res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    path = 'http://localhost:8000/chefs/'.concat(req.params.chef_id);
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/ingredients/:ingredient_id', async (req,res) => {
  try {
    path = 'http://localhost:8000/ingredients/'.concat(req.params.ingredient_id);
    const response = await axios.get(path);
    res.json(response.data);
  } catch(error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/getunits', async(req,res) => {
  try {
    path = 'http://localhost:8000/getunits';
    const response = await axios.get(path);
    res.json(response.data);
  } catch(error) {
    console.error(error);
    res.status(500).json({error: 'Internal Server Error'});
  }
});

app.get('/api/difficulty/:difficulty_id', async (req,res) => {
  try {
    path = 'http://localhost:8000/difficulty/'.concat(req.params.difficulty_id);
    const response = await axios.get(path);
    res.json(response.data);
  } catch(error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/cuisine/:cuisine_id', async (req,res) => {
  try {
    path = 'http://localhost:8000/cuisine/'.concat(req.params.cuisine_id);
    const response = await axios.get(path);
    res.json(response.data);
  } catch(error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});


app.get('/api/instructions/:recappie_id', async (req,res) => {
  try {
    path = 'http://localhost:8000/getinstructions/'.concat(req.params.recappie_id);
    const response = await axios.get(path);
    res.json(response.data);
  } catch(error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/recappieingredients/:recappie_id', async (req,res) => {
  try {
    path = 'http://localhost:8000/getrecappieingredients/'.concat(req.params.recappie_id);
    const response = await axios.get(path);
    //console.log(response.data);
    res.json(response.data);
  } catch(error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error'});
  }
});

app.post('/api/search', async (req,res) => {
  try {
    query = req.get('Query');
    const response = await axios.post('http://localhost:8000/search', {
      'Query': query
      }, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    res.json(response.data);
    } catch(error) {
      res.json('');
    }
});

app.get('/api/checkusername/:username', async(req,res) => {
  try {
    username = req.params.username;
    path = 'http://localhost:8000/checkusername/'.concat(username);
    const response = await axios.get(path);
    res.json(response.data);
  } catch(error) {
    res.json('');
  }
});

app.get('/api/generate-ical/:recappie_id/:date', async (req, res) => {
  recappie_id = req.params.recappie_id;
  date = req.params.date.toString();
  path = 'http://localhost:8000/recappies_new/'.concat(recappie_id);
  const response = await axios.get(path);
  date_split = date.split('-');
  year = parseInt(date_split[0]);
  month = parseInt(date_split[1]);
  day = parseInt(date_split[2].split('T')[0]);
  hour = parseInt(date_split[2].split('T')[1].split(':')[0]);
  minute = parseInt(date_split[2].split('T')[1].split(':')[1]);
  prep = response.data['Preptime'];
  cooking = response.data['Time'];
  time = parseInt(prep) + parseInt(cooking);
  const event = {
    start: [year, month, day, hour, minute],
    duration: {hours: 0, minutes: 30},
    title: response.data['Title'].concat(' from Recappie'),
    description: response.data['Description'],
    url: 'https://recappie.com/recappies.html?r='.concat(recappie_id),
    alarms: [
      {
        action: 'display',
        trigger: {minutes:time, before:true},
        description: 'Time to start preparing your delicious recappie'
      },
    ]
  }
  //console.log(event);
  ics.createEvent(event, (error,value) => {
    if(error){
      console.log(error);
      return
    }
    res.setHeader('Content-Type', 'text/calendar');
    res.setHeader('Content-Disposition', 'attachment: filename=recappie-event.ics')
    res.send(value);
    return
  })

});

app.get('/chef', (req,res) => {
  res.sendFile(__dirname + '/public/chef.html');
});

// route to get the recappies from a given chef_id
app.get('/api/myrecappies/:chef_id', async (req,res) => {
  try {
    path = 'http://localhost:8000/myrecappies/'.concat(req.params.chef_id);
    const response = await axios.get(path);
    res.json(response.data);
  } catch(error) {
    res.json(0);
  }
});

// New popular recappies api
app.get('/api/popularrecappies', async (req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    const path = 'http://localhost:8000/popularrecappies';
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
  } catch(error) {
    res.json(0)
  }
});

// ============================= AUTHENTICATED =============================
// Middleware to check if the user is sending creds cookie
app.use(function(req, res, next) {
  if (!req.cookies.recappie) {
    return res.redirect('/login');
  }
  next();
});

// Route to allow chefs to upload new media for their recappies
app.post('/api/uploadrecappiemedia/:recappie_id', upload.array('new_media'), async(req,res) => {
  try {
    recappie_id = req.params.recappie_id
    //console.log(req.files);
    const uploadedFiles = req.files.map(file => ({
      path: file.path,
      size: file.size,
      mimetype: file.mimetype,
      name: file.filename,
      newname: file.filename,
      originalname: file.originalname
    }));
    msg = '0';
    uploadedFiles.forEach(async function(file) {
      //console.log(file);
      console.log(file.name);
      // Check size to make sure not too big
      if(file.size > 10485760) {
        fs.unlinkSync(file.path);
        msg = '2';
        return;
      }
      // Check mimetype to make sure an image or a video
      if(!file.mimetype.includes('image')){
        if(!file.mimetype.includes('video')){
          fs.unlinkSync(file.path);
          msg = '1';
          return;
        }
        else {
          mimetype = file.mimetype.split('/')[1];
          extension = '';
          if(mimetype == 'quicktime'){
            extension = '.mov';
          }
          else if (mimetype == 'mp4'){
            extension = '.mp4';
          }
          else if (mimetype == 'webm'){
            extension = '.webm';
          }
          file.newname = 'v_'.concat(file.name).concat(extension);
        }
      }
      mimetype = file.mimetype.split('/')[1];
      if(mimetype == 'webp'){
        file.newname = file.name.concat('.webp');
      }



      // Set the destination path
      const newPath = 'public/images/recappie_media/'.concat(file.newname);
      //fs.rename('images/'.concat(file.name), newPath, function (err) {
      //  if (err) throw err
        //console.log('Successfully renamed to '.concat(newPath));
      //});
      // Do appropriate resizing using sharp module

      try {
        await sharp('images/'.concat(file.name))
        .rotate()
        .resize({
          fit: 'contain',
          width: 600
          })
        .toFile(newPath)
      } catch(error) {
        console.log('Error in Sharp so doing it manually...');
        fs.rename('images/'.concat(file.name), newPath, function (err) {
          if (err) throw err
        });
        // Try to remove metadata
        const command = "exiftool -all:all= -r ".concat(newPath)
        exec(command, (error, stdout, stderr) => {
          if (error) {
            console.log(`error: ${error.message}`);
          }
          if (stderr) {
            console.log(`stderr: ${stderr}`);
          }
          console.log(`stdout: ${stdout}`);
          fs.unlinkSync(newPath.concat('_original'));
        });
        const convert_command = "python3 ../utils/video_compress.py ".concat(file.newname);
        exec(convert_command, (error, stdout, stderr) => {
          if (error) {
            console.log(`error: ${error.message}`);
          }
          if (stderr) {
            console.log(`stderr: ${stderr}`);
          }
          console.log(`stdout: ${stdout}`);
        });

      }

      // Grab the cookie for the chef who uploaded
      // Prepare a request to the backend to update the database for that piece of media
      cookie_value = 'recappie='.concat(req.cookies.recappie);
      const response = await axios.post('http://localhost:8000/updaterecappiemedia/'.concat(recappie_id), {
        'Filename': 'images/recappie_media/'.concat(file.newname)
        }, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Cookie': cookie_value
        }
      });

      });
      res.redirect('/editrecappie?r='.concat(recappie_id.toString()).concat('&msg=').concat(msg).concat('#Media'));

  } catch(error) {
    res.json(0);
  }
  });


// Remove recappie media
app.post('/api/removemedia/:recappie_id', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    media = req.get('Media');
    //console.log(media);
    const path = 'http://localhost:8000/removemedia/'.concat(req.params.recappie_id);

    // Remove from the database
    const response = await axios.post(path, {
      'Filename': media
      }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json(0);
    return
  } catch(error) {
    res.json(0);
  };
});

// Route to allow chef to change their image icon
app.post('/api/changeicon', upload.single('new_icon'), async(req,res) => {
  try {
    if (!req.file) {
      res.redirect('/cookbook');
      return;
    }
    const {filename, mimetype, size} = req.file;
    // Check mimetype to make sure image
    if(!mimetype.includes('image')){
      fs.unlinkSync('images/'.concat(filename));
      //sendWsMessage('Not an image');
      res.redirect('/cookbook?msg=1');
      return;
    }
    // Check size to make sure not too big
    if (size > 5242880){
      fs.unlinkSync('images/'.concat(filename));
      //sendWsMessage('File too large' );
      res.redirect('/cookbook?msg=2');
      return;
    }
    // Copy the file to the right place
    const newPath = 'public/images/users/'.concat(filename);
    // Do appropriate resizing using sharp module
    try {
      await sharp('images/'.concat(filename))
      .rotate()
      .resize({
        fit: 'contain',
        width: 600
        })
      .toFile(newPath)
    } catch(error) {
      console.log('Error in Sharp so doing it manually...');
      fs.rename('images/'.concat(filename), newPath, function (err) {
        if (err) throw err
      });
    }
    //fs.rename('images/'.concat(filename), newPath, function (err) {
      //if (err) throw err
      //console.log('Successfully renamed to '.concat(newPath));
    //});


    // Grab the cookie for the chef who uploaded
    // Prepare a request to the backend to update the database for that user
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    const response = await axios.post('http://localhost:8000/updatecheficon', {
      'Filename': 'images/users/'.concat(filename)
      }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.redirect('/cookbook?msg=0');
  } catch(error) {
    res.status(500).send(error)
  };
});

// Route to allow chef to change an icon for a recappie
app.post('/api/changerecappieicon/:recappie_id', upload.single('new_icon'), async(req,res) => {
  try {
    recappie_id = req.params.recappie_id
    if (!req.file) {
      res.redirect('/editrecappie?r='.concat(recappie_id.toString()));
      return;
    }
    const {filename, mimetype, size} = req.file;
    // Check mimetype to make sure image
    if(!mimetype.includes('image')){
      fs.unlinkSync('images/'.concat(filename));
      //sendWsMessage('Not an image file');
      res.redirect('/editrecappie?r='.concat(recappie_id.toString()).concat('&msg=1'));
      return;
    }
    // Check size to make sure not too big
    if (size > 5242880){
      fs.unlinkSync('images/'.concat(filename));
      sendWsMessage('File too large');
      res.redirect('/editrecappie?r='.concat(recappie_id.toString()).concat('&msg=2'));
      return;
    }
    // Copy to the right place
    const newPath = 'public/images/recappie_icons/'.concat(filename);
    try {
      await sharp('images/'.concat(filename))
      .rotate()
      .resize({
        fit: 'contain',
        width: 600
        })
      .toFile(newPath)
    } catch(error) {
      console.log('Error in Sharp so doing it manually...');
      fs.rename('images/'.concat(filename), newPath, function (err) {
        if (err) throw err
      });
    }
    //fs.rename('images/'.concat(filename), newPath, function (err) {
      //if (err) throw err
      //console.log('Successfully renamed to '.concat(newPath));
    //});
    // Grab the cookie for the chef who uploaded
    // Prepare a request to the backend to update the database for that user
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    const response = await axios.post('http://localhost:8000/updaterecappieicon/'.concat(recappie_id), {
      'Filename': 'images/recappie_icons/'.concat(filename)
      }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.redirect('/editrecappie?r='.concat(recappie_id).concat('&msg=0'));
  } catch(error) {
    res.status(500).send(error)
  };
});

// New Recent Recappies api
app.get('/api/recentrecappies', async (req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    const path = 'http://localhost:8000/recentrecappies';
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
  } catch(error) {
    res.json(0)
  }
});



// cookbook only shows if user has a valid jwt token
app.get('/cookbook', async(req, res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    const response = await axios.get('http://localhost:8000/users/me', {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.sendFile(__dirname + '/public/cookbook.html');
  } catch(error) {
    res.clearCookie('recappie');
    res.redirect('/login.html?msg=2');
  }
});

// Account only shows if user has a valid jwt token
app.get('/account', async(req, res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    const response = await axios.get('http://localhost:8000/users/me', {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.sendFile(__dirname + '/public/account.html');
  } catch(error) {
    console.log(error);
    res.sendFile(__dirname + '/public/login.html');
  }
});

// Helper route to get the current user's ID
app.get('/api/whoami', async(req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    const response = await axios.get('http://localhost:8000/users/me', {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response['data']);
} catch(error) {
  res.json(0);
  }
});

// Route to get recappies for the current chef
app.get('/api/myrecappies', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    path = 'http://localhost:8000/myrecappies'
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
  } catch(error) {
    res.json(0);
  }
});

app.get('/api/myfavourites', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    path = 'http://localhost:8000/myfavourites'
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
  } catch(error) {
    res.json(0);
  }
});

app.get('/api/myfollowers', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    path = 'http://localhost:8000/myfollowers'
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
  } catch(error) {
    res.json(0);
  }
});

app.get('/api/myfollowed', async(req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    path = 'http://localhost:8000/myfollowed';
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
  } catch(error) {
    res.json(0);
  }
});

app.get('/api/myblocked', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    path = 'http://localhost:8000/myblocked'
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
  } catch(error) {
    res.json(0);
  }
});

app.get('/api/addfavourite/:recappie_id', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    const path = 'http://localhost:8000/addfavourite/'.concat(req.params.recappie_id);
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(0);
    return
  } catch(error) {
    res.json(0);
  }
});

app.get('/api/removefavourite/:recappie_id', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    const path = 'http://localhost:8000/removefavourite/'.concat(req.params.recappie_id);
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(0);
    return
  } catch(error) {
    res.json(0);
  }
});

app.get('/api/checkfavourite/:recappie_id', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    const path = 'http://localhost:8000/checkfavourite/'.concat(req.params.recappie_id);
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
    return
  } catch(error) {
    res.json(0);
  }
});

app.get('/api/deleterecappie/:recappie_id', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    path = 'http://localhost:8000/deleterecappie/'.concat(req.params.recappie_id)
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
    return
  } catch(error) {
    res.json(0);
  }
});


app.get('/deleteaccount', async (req,res) => {
  try {
    cookie = req.cookies.recappie;
    cookie_value = 'recappie='.concat(cookie);
    console.log('About to delete account for this chef...');
    path = 'http://localhost:8000/deletechefaccountpermanent';
    const response = await axios.get(path, {
      headers: {
        'Cookie': cookie_value
      }
    });
    res.clearCookie('recappie');
    res.redirect('/index.html');
    return
  } catch(error) {
    res.json(0);
  }
});


updateValues =
{
  'description': 'updatechefdescription',
  'title': 'updaterecappietitle',
  'rdescription': 'updaterecappiedescription',
  'rtime': 'updaterecappietime',
  'rpreptime': 'updaterecappiepreptime',
  'rserves': 'updaterecappieserves',
  'rdifficulty': 'updaterecappiedifficulty',
  'rcuisine': 'updaterecappiecuisine',
  'addmealindex': 'addmealindex',
  'removemealindex': 'removemealindex'
}
updateKeys = Object.keys(updateValues);

// GENERIC RECAPPIE/CHEF UPDATE API TO RULE THEM ALL
app.post('/api/update/:type/:id', async(req, res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    new_value = validator.escape(req.get('NewValue').toString());
    if (new_value == '') {
      new_value = ' ';
    }
    id = req.params.id;
    type = req.params.type;
    if(type == 'rdescription'){
      if(new_value.length > 200){
        new_value = new_value.substring(0,200).concat('...');
      }
      new_value = req.get('NewValue').toString();
    }
    if (updateKeys.includes(type)) {
      const api_path = updateValues[type];
      //console.log(api_path);
      //console.log('About to call fastapi to update something...');
      //console.log(new_value)
      const path = 'http://localhost:8000/'.concat(api_path);
      const response = await axios.post(path, {
         'ID': id,
         'param_1': new_value
       }, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Cookie': cookie_value
        }
      });
      //console.log(response.data);
      res.json(1);

    }
    else {
      //console.log('Not a valid type');
      res.json(0);
    }
  } catch(error) {
    res.json(0);
  }
});

//UPDATE ROUTES NEED TO BE PROTECTED WITH CHEF_ID VERIFICATION ON THE FASTAPI-SIDE
// Route to update a chef description
// DEPRECATED
app.post('/api/updateChefDescription/:chef_id', async(req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    new_description = validator.escape(req.body.description);
    //console.log(new_description)
    if (new_description == ''){
      new_description = ' ';
    }
    chef_id = req.params.chef_id;
    const response = await axios.post('http://localhost:8000/updatechefdescription', {
      'Description': new_description,
      'Chef': chef_id,
      }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return
  } catch(error) {
    res.json(0);
  }
});

// Route to update the instruction step of a recappie
// PROTECTED
app.post('/api/updateRecappieInstruction/:recappie_id/:step', async(req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    new_instruction = validator.escape(req.get('UpdateInstruction'));
    console.log(new_instruction);
    if (new_instruction == '') {
      //console.log('New instruction was blank, setting to single space');
      new_instruction = ' '
    }
    recappie_id = req.params.recappie_id;
    step = req.params.step;
    const response = await axios.post('http://localhost:8000/updaterecappieinstruction', {
      'Instruction': new_instruction,
      'Recappie': recappie_id,
      'Step': step
      }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json(response.data);
    //console.log(response.data);
    return
  }
  catch(error) {
    res.json(0);
  }
});

app.post('/api/assignInstructionMedia/:recappie_id/:step', async(req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    new_media = req.get('Media');
    recappie_id = req.params.recappie_id;
    step = req.params.step;
    const response = await axios.post('http://localhost:8000/updaterecappieinstructionmedia', {
      'Media': new_media,
      'Recappie': recappie_id,
      'Step': step
      }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return
  }
  catch(error) {
    res.json(0);
  }
});

// Route to delete the instruction step of a recappie
app.get('/api/deleteRecappieInstruction/:recappie_id/:step', async (req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    recappie_id = req.params.recappie_id;
    step = req.params.step;
    const response = await axios.post('http://localhost:8000/deleterecappieinstruction', {
      'Recappie': recappie_id,
      'Step': step
    }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return
  }
  catch(error) {
    res.json(0);
  }
});

app.get('/api/deleteRecappieIngredient/:recappie_id/:ingredient', async (req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    recappie_id = req.params.recappie_id;
    ingredient = req.params.ingredient;
    const response = await axios.post('http://localhost:8000/deleterecappieingredient', {
      'Recappie': recappie_id,
      'Ingredient': ingredient
    }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return
  } catch(error) {
    res.json(0);
  }
});

// Route to update the ingredient of a recappie
// PROTECTED
app.post('/api/updateRecappieIngredient/:recappie_id/:ingredient_number/:type', async(req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    new_value = validator.escape(req.get('UpdateValue'));
    if (new_value == ''){
      //console.log('New value was nothing setting to single space character')
      new_value = ' '
    }
    //console.log(new_value);
    recappie_id = req.params.recappie_id;
    //console.log(recappie_id);
    ingredient_number = req.params.ingredient_number
    //console.log(ingredient_number);
    type = req.params.type
    //console.log(type);
    const response = await axios.post('http://localhost:8000/updaterecappieingredient', {
      'Value': new_value,
      'Recappie': recappie_id,
      'IngredientNumber': ingredient_number,
      'Type': type
      }, {
      headers: {
      'Content-Type': 'multipart/form-data',
      'Cookie': cookie_value
      }
    });
    res.json('');
    return
  } catch(error) {
    res.json(0);
  }
});

app.post('/api/updateRecappieInfluence/:recappie_id', async(req,res) => {
  try {
    recappie_id = req.params.recappie_id;
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    //msg = 'Update influence on recappie '.concat(recappie_id.toString());
    //msg += ' with influence of: ';
    //msg += req.body.influence;
    //console.log(req.body.influence);

    const response = await axios.post('http://localhost:8000/updaterecappieinfluence', {
      'Recappie': recappie_id,
      'Influence': req.body.influence
      }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return

  } catch(error) {
    res.json(0);
  }
});

app.post('/api/addRecappieReview/:recappie_id', async(req,res) => {
  try {
    recappie_id = req.params.recappie_id;
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    msg = 'Adding a review for recappie '.concat(recappie_id.toString());
    msg += ' with rating of: ';
    msg += req.body.rating;
    msg += ' and a review of: ';
    msg += req.body.review;
    //console.log(msg);

    const response = await axios.post('http://localhost:8000/addrecappiereview/'.concat(recappie_id), {
      'Rating': req.body.rating,
      'Review': req.body.review
      }, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return

  } catch(error) {
    res.json(0);
  }
});

// Route to edit recappie
app.get('/editrecappie', async(req,res) => {
   cookie_value = 'recappie='.concat(req.cookies.recappie);
   recappie_id = req.query.r;
   //console.log(recappie_id);
   console.log('Checking access for recappie '.concat(recappie_id));
   const response = await axios.get('http://localhost:8000/checkaccess/'.concat(recappie_id), {
     headers: {
       'Content-Type': 'multipart/form-data',
       'Cookie': cookie_value
     }
   });
   //console.log(response.data);
   if (response.data === 1) {
     res.sendFile(__dirname + '/public/editrecappie.html');
   }
   else {
     res.redirect('/cookbook');
   }
});

// Route to add a recappie
// PROTECTED
app.get('/addNewRecappie/:chef_id', async(req,res) => {
  try {
  cookie_value = 'recappie='.concat(req.cookies.recappie);
  chef_id = req.params.chef_id;
  const response = await axios.post('http://localhost:8000/addnewrecappie', {
      'Chef': chef_id
    }, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'Cookie': cookie_value
    }
  });
  //console.log(response.data);
  res.redirect('/editrecappie?r='.concat(response.data.toString()));
  } catch(error) {
    res.json('');
  }
});


// Route to allow a chef to change their password
app.get('/passwordreset', (req,res) => {
  res.sendFile(__dirname + '/public/passwordreset.html')
});



// Route that changes a users password
app.post('/passwordreset', [
 // Express validator checks
 check('password').isLength({ min: 8}).withMessage('Length must be at least 8 characters'),
 check('confirm_password').custom((value, {req}) => {
   if (value !== req.body.password) {
     throw new Error('Passwords do not match')
   }
   return 1;
 }),
],
async(req,res) => {
  // Validate input
  const errors = validationResult(req);
  //console.log(errors);
  if (!errors.isEmpty()) {
    // Simple error handling back to password reset page
    var extractedErrors = [];
    errors.array().map(err => extractedErrors.push(err.msg));
    msg = extractedErrors[0];
    if (msg.includes("Passwords")) {
      return res.redirect('/passwordreset?errors=3');
    }
    else if (msg.includes('Length')) {
      return res.redirect('/passwordreset?errors=2');
    }
    else {
      return res.redirect('/passwordreset?errors=1');
    }

  }
  // Password reset logic
   try {
     cookie_value = 'recappie='.concat(req.cookies.recappie);
     const response = await axios.post('http://localhost:8000/passwordreset', {
     'password': req.body.password
    }, {
    headers: {
      'Content-Type': 'multipart/form-data',
      'Cookie': cookie_value
    }
  });
  res.redirect('/logout');
  } catch(error) {
    res.redirect('/cookbook');
  }
})

app.get('/api/followchef/:chef_id', async(req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    chef_id = req.params.chef_id;
    const response = await axios.get('http://localhost:8000/followchef/'.concat(chef_id), {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
     });
    res.json('');
    return
  } catch(error){
    res.redirect('/cookbook');
  }
});

app.get('/api/unfollowchef/:chef_id', async(req,res) => {
  try{
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    chef_id = req.params.chef_id;
    const response = await axios.get('http://localhost:8000/unfollowchef/'.concat(chef_id), {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return
  } catch(error){
    res.redirect('/cookbook');
  }
});

app.get('/api/followstatus/:chef_id', async(req,res) => {
  cookie_value = 'recappie='.concat(req.cookies.recappie);
  chef_id = req.params.chef_id;
  const response = await axios.get('http://localhost:8000/followstatus/'.concat(chef_id), {
     headers: {
       'Content-Type': 'multipart/form-data',
       'Cookie': cookie_value
     }
   });
  result = {'follow': response.data.toString()}
  res.json(result);
  return
});

app.get('/api/blockchef/:chef_id', async(req,res) => {
  try{
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    chef_id = req.params.chef_id;
    const response = await axios.get('http://localhost:8000/blockchef/'.concat(chef_id), {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return
  } catch(error){
    res.redirect('/cookbook');
  }
});

app.get('/api/unblockchef/:chef_id', async(req,res) => {
  try{
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    chef_id = req.params.chef_id;
    const response = await axios.get('http://localhost:8000/unblockchef/'.concat(chef_id), {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Cookie': cookie_value
      }
    });
    res.json('');
    return
  } catch(error){
    res.redirect('/cookbook');
  }
});

app.get('/api/updatechefusername/:new_username', async(req,res) => {
  try {
    cookie_value = 'recappie='.concat(req.cookies.recappie);
    new_username = req.params.new_username;
    const response = await axios.get('http://localhost:8000/updatechefusername/'.concat(new_username), {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Cookie': cookie_value
        }
       });
    result = response.data;
    res.json('')
  return
  } catch(error){
    res.redirect('/account');
  }

})


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

