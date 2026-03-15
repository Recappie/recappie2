import base64
import bcrypt
import json
import sqlite3
from fastapi import Cookie, FastAPI, Form, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.responses import HTMLResponse, Response
from passlib.context import CryptContext
from typing import Annotated, Optional
import httpx
from auth.auth_handler import signJWT, decodeJWT
from validate_email_address import validate_email
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication
from email import encoders
from getpass import getpass  # Use for securely inputting the password
from jinja2 import Environment, FileSystemLoader
import logging
from recappie import *

logging.basicConfig(level=logging.DEBUG,
                    format='%(asctime)s - %(levelname)s - %(message)s',
                    handlers = [
                        logging.FileHandler('recappie.log'),
                        logging.StreamHandler()
                    ]
)


app = FastAPI()

logging.debug('====== Application restarted ======')

# OAuth2 for handling token-based authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

environment = Environment(loader=FileSystemLoader("emailTemplates/"))


@app.get("/")
async def root():
    return {"message": "Welcome to Recappie!"}

@app.get('/checkaccess/{recappie_id}')
async def check_access(request: Request, recappie_id: int):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    return res

@app.get('/verify/{code}')
async def verify_account(code: str):
    verifyAccount(code)
    return

@app.get("/recappies/{recappie_id}")
async def display_recappie(recappie_id: int):
    recappie = get_recappie(recappie_id)
    return recappie

@app.get("/recappies_new/{recappie_id}")
async def display_recappie_better(recappie_id: int):
    recappie = get_recappie_better(recappie_id)
    return recappie

@app.get("/recappies")
async def display_all_recappies():
    recappies = get_all_recappies()
    return recappies

@app.get("/recent_recappies")
async def get_latest_recappie_id():

    latest_recappie = get_latest_reccapie()['ID']
    return latest_recappie

@app.get("/recentrecappies")
async def get_recent_recappies(request: Request):
    recappies = getRecentRecappies()
    return recappies

@app.get("/popularrecappies")
async def get_popular_recappies(request: Request):
    recappies = getPopularRecappies()
    return recappies

@app.get("/chefs/{chef_id}")
async def display_chef(request: Request, chef_id: int):
    if int(chef_id) > 0:
        chef = get_chef(chef_id)
        return chef
    else:
        return ''

@app.get("/ingredients/{ingredient_id}")
async def display_ingredient(ingredient_id: int):
    ingredient = get_ingredient(ingredient_id)
    return ingredient

@app.get("/getallingredients")
async def get_all_ingredients():
    ingredients = getAllIngredients()
    return ingredients

@app.get("/getallunits")
async def get_all_units():
    units = getAllUnits()
    return units

@app.get("/getallcuisine")
async def get_all_cuisine():
    units = getAllCuisine()
    return units

@app.get("/difficulty/{difficulty_id}")
async def display_difficulty(difficulty_id: int):
    difficulty = get_difficulty(difficulty_id)
    return difficulty

@app.get("/cuisine/{cuisine_id}")
async def display_cuisine(cuisine_id: int):
    cuisine = get_cuisine(cuisine_id)
    return cuisine

@app.get("/instructions/{recappie_id}")
async def display_instructions(recappie_id: int):
    instructions = get_instructions(recappie_id)
    return instructions

@app.get("/getinstructions/{recappie_id}")
async def display_instructions_new(recappie_id: int):
    instructions = get_instructions_new(recappie_id)
    return instructions

@app.get("/recappieingredients/{recappie_id}")
async def display_recappie_ingredients(recappie_id: int):
    ingredients = get_recappie_ingredients(recappie_id)
    return ingredients

@app.get("/getrecappieingredients/{recappie_id}")
async def display_ingredients_new(recappie_id: int):
    ingredients = get_ingredients_new(recappie_id)
    return ingredients

@app.get("/getunits")
async def get_units():
    units = getUnits()
    return units

@app.get("/recappiemeals/{recappie_id}")
async def display_recappie_meals(recappie_id: int):
    meals = get_recappie_meals(recappie_id)
    return meals

@app.get("/myrecappies")
async def my_recappies_new(request: Request):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    recappies = get_my_recappies_new(chef_id)
    return recappies

@app.get("/myfavourites")
async def my_favourites(request: Request):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    recappies = get_favourites(chef_id)
    return recappies

@app.get("/myfollowed")
async def my_followed(request: Request):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    chefs = get_followed(chef_id)
    return chefs

@app.get("/myfollowers")
async def my_followers(request: Request):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    chefs = get_followers(chef_id)
    return chefs

@app.get("/myblocked")
async def my_followers(request: Request):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    chefs = get_blocked(chef_id)
    return chefs

@app.get("/addfavourite/{recappie_id}")
async def add_favourite(request:Request, recappie_id: int):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    addFavourite(chef_id, recappie_id)
    return ''

@app.get("/removefavourite/{recappie_id}")
async def remove_favourite(request: Request, recappie_id: int):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    removeFavourite(chef_id, recappie_id)
    return ''

@app.get("/checkfavourite/{recappie_id}")
async def check_favourite(request: Request, recappie_id: int):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = checkFavourite(chef_id, recappie_id)
    return res

# Route to get recappies associated with a given chef_id
@app.get("/myrecappies/{chef_id}")
async def my_recappies(chef_id: int):
    recappies = get_my_recappies(chef_id)
    return recappies

# Route to get token for login
@app.post("/token")
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    user_id, user, hashed_password, verified = get_user_login_details(form_data.username)
    hashed_password = str(hashed_password)
    if user:
        if verified == 1:
            hashed_password = bytes(hashed_password, 'utf-8')
            pw_check = bytes(form_data.password, 'utf-8')
            salt = bcrypt.gensalt()
            if bcrypt.checkpw(pw_check, hashed_password):
                jwt = signJWT(user_id)
                return {"access_token": jwt['access_token'], "token_type": "bearer", }
        elif verified == 0:
            return {}
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

# Route to add a chef to the database
@app.post("/addchef")
async def add_chef(username: Annotated[str, Form()], email: Annotated[str, Form()], password: Annotated[str, Form()]):
    password = bytes(password, 'utf-8')
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(password, salt)
    code = rand_pass(12)
    res = insert_chef(username, email.lower(), hashed_password, code)
    verification_link = 'https://recappie.com/verify/' + str(code)
    if res:
        send_email(email.lower(), 'Welcome to recappie!', "signup.html", [username, verification_link])
        #send_email('chris@recappie.com', 'New chef signed up', 'new-chef.html', [username])
        #send_email('rich@recappie.com', 'New chef signed up', 'new-chef.html', [username])
        return res, verification_link
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Error inserting user",
        )

# Route to update a chef's description in the datadase
@app.post("/updatechefdescription")
async def update_chef_description(request: Request, Description: Annotated[str, Form()], Chef: Annotated[str, Form()]):
    chef_id = int(Chef)
    jwt = request.cookies.get('recappie')
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    if int(chef_id_from_token) == int(chef_id):
        updateChefDescription(Description, chef_id)
        return 'Success'
    return ''

@app.post("/updaterecappietitle")
async def update_recappie_title(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str, Form()]):
    recappie_id = int(ID)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res == 1:
        updateRecappieTitle(param_1, recappie_id)
        return 'Success'
    return ''

@app.post("/updaterecappiedescription")
async def update_recappie_description(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str,
Form()]):
    recappie_id = int(ID)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res == 1:
        updateRecappieDescription(param_1, recappie_id)
        return 'Success'
    return ''

@app.post("/updaterecappietime")
async def update_recappie_time(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str, Form()]):
    recappie_id = int(ID)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res == 1:
        Time = int(param_1)
        updateRecappieTime(Time, recappie_id)
        return 'Success'
    return ''

@app.post("/updaterecappiepreptime")
async def update_recappie_prep_time(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str,Form()]):
    recappie_id = int(ID)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        Preptime = int(param_1)
        updateRecappiePrepTime(Preptime, recappie_id)
        return 'Success'
    return ''

@app.post("/updaterecappieserves")
async def update_recappie_serves(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str, Form()]):
    recappie_id = int(ID)
    serves = int(param_1)
    if check_valid_recappie_id(recappie_id):
        jwt = request.cookies.get('recappie')
        chef_id = get_chef_id_from_jwt(jwt)
        res = check_access_to_recappie(chef_id, recappie_id)
        if res == 1:
            updateRecappieServes(serves, recappie_id)
            return 'Success'
    return ''

@app.post("/updaterecappiedifficulty")
async def update_recappie_difficulty(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str,
Form()]):
    recappie_id = int(ID)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res == 1:
        difficulty = int(param_1)
        updateRecappieDifficulty(difficulty, recappie_id)
        return 'Success'
    return ''

@app.post("/updaterecappieinstruction")
async def update_recappie_instruction(request: Request, Instruction: Annotated[str, Form()], Recappie: Annotated[str,
Form()], Step: Annotated[str, Form()]):
    recappie_id = int(Recappie)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    instruction = base64.b64decode(Instruction).decode('utf-8')
    logging.debug('Decoded new instruction from base64 to: ' + str(instruction))
    number_of_steps = 0
    if res:
        instruction_list = instruction.split(',,')
        instruction_list_processed = []
        for ins in instruction_list:
            if ins != '':
                instruction_list_processed.append(ins)
        number_of_steps = len(instruction_list_processed)
        step = int(Step)
        if number_of_steps > 1:
            updateRecappieInstructionSteps(recappie_id, step, number_of_steps)
        step_index = step
        for ins in instruction_list_processed:
            updateRecappieInstruction(str(ins.strip(',')), recappie_id, step_index)
            step_index += 1
    return number_of_steps

@app.post("/updaterecappieinstructionmedia")
async def update_recappie_instruction_media(request: Request, Media: Annotated[str, Form()], Recappie: Annotated[str, Form()], Step: Annotated[str, Form()]):
    recappie_id = int(Recappie)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        step = int(Step)
        updateRecappieInstructionMedia(recappie_id, step, Media)
        return 'Success'
    return ''

@app.post("/deleterecappieinstruction")
async def delete_recappie_instruction(request: Request, Recappie: Annotated[str,
Form()], Step: Annotated[str, Form()]):
    recappie_id = int(Recappie)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        step = int(Step)
        deleteRecappieInstruction(recappie_id, step)
        return 'Success'
    return ''

@app.post("/deleterecappieingredient")
async def delete_recappie_ingredient(request: Request, Recappie: Annotated[str, Form()], Ingredient: Annotated[str,
Form()]):
    recappie_id = int(Recappie)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        position = int(Ingredient)
        deleteRecappieIngredient(recappie_id, position)
        return 'Success'
    return ''

@app.post("/updaterecappiecuisine")
async def update_recappie_cuisine(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str, Form()]):
    recappie_id = int(ID)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        cuisine_exists = checkCuisineExists(param_1)
        if cuisine_exists != 0:
            updateRecappieCuisine(recappie_id, cuisine_exists)
        else:
            res = addNewCuisine(param_1)
            updateRecappieCuisine(recappie_id, res)
        return 'Success'
    return ''

@app.post("/updaterecappieingredient")
async def update_recappie_cuisine(request: Request, Value: Annotated[str, Form()], Recappie: Annotated[str, Form()],
                                  IngredientNumber: Annotated[str, Form()], Type: Annotated[str, Form()]):
    recappie_id = int(Recappie)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        ingredient_number = int(IngredientNumber)
        if Type == 'i':
            ingredient_exists = checkIngredientExists(Value)
            if ingredient_exists != 0:
                updateRecappieIngredient(recappie_id, ingredient_number, ingredient_exists)
            else:
                res = addNewIngredient(Value)
                updateRecappieIngredient(recappie_id, ingredient_number, res)
        elif Type == 'a':
            updateRecappieIngredientAmount(recappie_id, ingredient_number, Value)
        elif Type == 'u':
            updateRecappieIngredientUnit(recappie_id, ingredient_number, Value)
        else:
            return ''
        return 'Success'
    return ''

@app.post("/updaterecappieinfluence")
async def update_recappie_influence(request: Request, Recappie: Annotated[str, Form()], Influence: Annotated[str,
Form()]):
    recappie_id = int(Recappie)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        updateRecappieInfluence(recappie_id, Influence)
        return 'Success'
    return ''

@app.post("/addmealindex")
async def add_meal_index(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str, Form()]):
    recappie_id = int(ID)
    meal_id = int(param_1)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        exists = check_meal_index_exists(recappie_id, meal_id)
        if exists:
            return ''
        else:
            addMealIndex(recappie_id, meal_id)
            return 'Success'
    return ''

@app.post("/removemealindex")
async def remove_meal_index(request: Request, param_1: Annotated[str, Form()], ID: Annotated[str, Form()]):
    recappie_id = int(ID)
    meal_id = int(param_1)
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id, recappie_id)
    if res:
        exists = check_meal_index_exists(recappie_id, meal_id)
        if exists:
            removeMealIndex(recappie_id, meal_id)
            return 'Success'
        else:
            return ''
    return ''

#@app.post("/addnewrecappie")
#async def add_new_recappie(request: Request, Chef: Annotated[str, Form()]):
#    chef_id = int(Chef)
#    jwt = request.cookies.get('recappie')
#    chef_id_from_token = get_chef_id_from_jwt(jwt)
#    if int(chef_id_from_token) == int(chef_id):
#        latest_recappie = get_latest_reccapie()['ID']
#        new_id = latest_recappie + 1
#        addNewRecappie(new_id, chef_id)
#        return new_id
#    return ''

@app.post("/addnewrecappie")
async def add_new_recappie(request: Request, Chef: Annotated[str, Form()]):
    chef_id = int(Chef)
    jwt = request.cookies.get('recappie')
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    if int(chef_id_from_token) == int(chef_id):
        new_id = addNewRecappie(chef_id)
        return new_id
    return ''

@app.get('/deleterecappie/{recappie_id}')
async def delete_recappie(recappie_id: int, request: Request):
    jwt = request.cookies.get('recappie')
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    if check_access_to_recappie(chef_id_from_token, recappie_id):
        deleteRecappie(recappie_id)
    return ''

@app.post("/passwordreset")
async def update_chef_password(request: Request, password: Annotated[str, Form()]):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    password = bytes(password, 'utf-8')
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(password, salt)
    res = updateChefPassword(chef_id, hashed_password)
    if res:
        email = getEmailFromChefId(chef_id)[0]
        send_email(email, 'Your recappie password has just changed', 'passwordreset.html', [])
    return ''

@app.post("/unauthpasswordreset/{code}")
async def update_chef_password_unauth(code: str, password: Annotated[str, Form()]):
    password = bytes(password, 'utf-8')
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(password, salt)
    res = updateChefPasswordFromCode(code, hashed_password)
    if res:
        email = getEmailFromChefId(res)[0]
        send_email(email, 'Your recappie password has just changed', 'passwordreset.html', [])
    else:
        return 'Failure'
    return ''

@app.get("/requestpasswordreset/{email}")
async def send_password_reset(email: str):
    code = rand_pass(12)
    requestPasswordReset(email, code)
    reset_link = 'https://recappie.com/requestpasswordreset?code=' + code
    send_email(email, 'Recappie password reset request', 'requestpasswordreset.html', [reset_link])
    return ''

# Route to update the path of a chef icon
@app.post("/updatecheficon")
async def update_chef_icon(request: Request, Filename: Annotated[str, Form()]):
    jwt = request.cookies.get('recappie')
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    updateChefIcon(Filename, chef_id_from_token)
    return ''

@app.get("/updatechefusername/{new_username}")
async def update_chef_username(request: Request, new_username: str):
    jwt = request.cookies.get('recappie')
    #print(jwt)
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    updateChefUsername(chef_id_from_token, new_username)
    return ''

# Route to update the path of a recappie icon
@app.post("/updaterecappieicon/{recappie_id}")
async def update_chef_icon(recappie_id: int, request: Request, Filename: Annotated[str, Form()]):
    jwt = request.cookies.get('recappie')
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id_from_token, recappie_id)
    if res:
        updateRecappieIcon(Filename, chef_id_from_token, recappie_id)
    return ''

@app.post('/updaterecappiemedia/{recappie_id}')
async def update_recappie_media(recappie_id: int, request: Request, Filename: Annotated[str, Form()]):
    jwt = request.cookies.get('recappie')
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id_from_token, recappie_id)
    if res:
        updateRecappieMedia(recappie_id, chef_id_from_token, Filename)
        return 'Success'
    return ''

@app.post('/updaterecappieinstructionmedia/{recappie_id}/{step}')
async def update_recappie_instruction_media(recappie_id: int, step: int, request: Request, Filename: Annotated[str, Form()]):
    jwt = request.cookies.get('recappie')
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id_from_token, recappie_id)
    if res:
        updateRecappieInstructionMedia(recappie_id, step, Filename)
        return 'Success'
    return ''


@app.post('/removemedia/{recappie_id}')
async def remove_media(recappie_id: int, request: Request, Filename: Annotated[str, Form()]):
    jwt = request.cookies.get('recappie')
    chef_id_from_token = get_chef_id_from_jwt(jwt)
    res = check_access_to_recappie(chef_id_from_token, recappie_id)
    if res:
        removeMedia(recappie_id, Filename)
        return 'Success'
    return ''

@app.get('/followchef/{chef_id}')
async def follow_chef(chef_id: int, request:Request):
    jwt = request.cookies.get('recappie')
    follower_id = get_chef_id_from_jwt(jwt)
    followChef(chef_id, follower_id)
    chef = get_chef(chef_id)
    chefEmail = chef['Email']
    follower = get_chef(follower_id)
    followerName = follower['Name']
    send_email(chefEmail, 'You have a new follower on Recappie', 'follower.html', [followerName])
    return ''

@app.get('/unfollowchef/{chef_id}')
async def unfollow_chef(chef_id: int, request:Request):
    jwt = request.cookies.get('recappie')
    follower_id = get_chef_id_from_jwt(jwt)
    unfollowChef(chef_id, follower_id)
    return ''

@app.get('/blockchef/{block_id}')
async def block_chef(block_id: int, request:Request):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    blockChef(chef_id, block_id)
    return ''

@app.get('/unblockchef/{block_id}')
async def unblock_chef(block_id: int, request:Request):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    unblockChef(chef_id, block_id)
    return ''

@app.get('/followstatus/{chef_id}')
async def unfollow_chef(chef_id: int, request:Request):
    jwt = request.cookies.get('recappie')
    follower_id = get_chef_id_from_jwt(jwt)
    res = followStatus(chef_id, follower_id)
    return res

@app.post('/search')
async def conduct_recappie_search(Query: Annotated[str, Form()]):
    res = recappieSearch(Query)
    return res

@app.get('/checkusername/{username}')
async def check_username(username: str):
    res = checkUsername(username)
    return res

@app.get('/updaterecappieviews/{recappie_id}')
async def update_recappie_views(recappie_id: int):
    if check_valid_recappie_id((recappie_id)):
        chef_id = get_recappie_better(recappie_id)['Chef']
        #views = updateRecappieViews(recappie_id)
        views = updateRecappieViewsIndex(recappie_id, chef_id)
    return views

@app.post('/addrecappiereview/{recappie_id}')
async def add_recappie_review(recappie_id: int, request:Request, Rating: Annotated[str, Form()], Review: Annotated[str, Form()]):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    if int(Rating) < 1:
        return 'Failure'
    if int(Rating) > 5:
        return 'Failure'
    addRecappieReview(recappie_id, chef_id, Rating, Review)
    recappie_chef = get_recappie_better(recappie_id)['Chef']
    chef = get_chef(recappie_chef)
    reviewer = get_chef(chef_id)
    reviewerName = reviewer['Name']
    chefEmail = chef['Email']
    recappie = get_recappie_better(recappie_id)
    recappieName = recappie['Title']
    recappie_link = 'https://recappie.com/recappies?r=' + str(recappie_id)
    send_email(chefEmail,'The reviews are in!', 'review.html', [recappieName, recappie_link, reviewerName, Rating,
                                                                Review])
    return 'Success'

@app.get('/deletechefaccountpermanent')
async def delete_chef_account_permanent(request:Request):
    jwt = request.cookies.get('recappie')
    chef_id = get_chef_id_from_jwt(jwt)
    deleteChefAccountPermanent(chef_id)
    return 'Success'

# Route to get current user details
@app.get("/users/me")
async def read_users_me(request: Request, response: Response):
    try:
        #print('Getting jwt from cookie')
        jwt = request.cookies.get('recappie')
        #print(jwt)
    except:
        jwt = None
    if jwt:
        try:
            decoded = decodeJWT(jwt)
            result = decoded['user_id']
            #print(result)
            if result:
                return result
            else:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid credentials",
                    headers={"WWW-Authenticate": "Bearer"},
                )
        except:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )