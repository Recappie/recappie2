import bcrypt
import json
import sqlite3
from fastapi import Cookie, FastAPI, Form, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.responses import HTMLResponse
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
import random
import string
import time
import os
import datetime

logging.basicConfig(level=logging.DEBUG,
                    format='%(asctime)s - %(levelname)s - %(message)s',
                    handlers = [
                        logging.FileHandler('recappie.log'),
                        logging.StreamHandler()
                    ]
)


app = FastAPI()



logging.debug('====== Application restarted ======')

environment = Environment(loader=FileSystemLoader("emailTemplates/"))

# OAuth2 for handling token-based authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def get_db_connection():
    conn = sqlite3.connect('recappie.db')
    conn.row_factory = sqlite3.Row
    return conn

def rand_pass(size):
    generate_pass = ''.join([random.choice(string.ascii_uppercase + string.ascii_lowercase + string.digits) for n in
                           range(size)])
    return generate_pass

def get_recappie(recappie_id):
    conn = get_db_connection()
    try:
        recappie = conn.execute('SELECT * FROM recappies WHERE id = ?', (recappie_id,)).fetchone()
    except:
        recappie = {}
    return recappie
def get_recappie_better(recappie_id):
    logging.info('Retrieving recappie ' + str(recappie_id))
    conn = get_db_connection()
    recappie_details = conn.execute('SELECT ID,Chef,Title,Cuisine,Time,Difficulty,Media,Description,'
                                        'Serves, Preptime, Influence FROM recappies WHERE ID = ?', (recappie_id,
                                                                                                )).fetchone()

    cuisine_id = recappie_details[3]
    cuisine = get_cuisine(recappie_details[3])[1]
    difficulty_id = recappie_details[5]
    difficulty = get_difficulty(recappie_details[5])[1]

    img = conn.execute('SELECT Filepath FROM recappie_media WHERE Recappie = ? ORDER BY ID DESC', (recappie_id,
                                                                                                )).fetchall()


    images_list = [i[0] for i in img]
    cursor = conn.cursor()
    favs = cursor.execute('SELECT ID from chef_favourites WHERE Recappie = ?', (recappie_id,)).fetchall()
    favourites = len(favs)
    recappie_json = {'ID': recappie_details[0], 'Chef': recappie_details[1], 'Title': recappie_details[2], 'Cuisine':
                                                                                                         cuisine,
                     'Cuisine_id': cuisine_id,
                     'Time': recappie_details[4], 'Difficulty': difficulty,
                     'Media': recappie_details[6], 'Description': recappie_details[7], 'Serves': recappie_details[8],
                     'Preptime': recappie_details[9], 'Influence': recappie_details[10]}

    meals = get_recappie_meals(recappie_id)
    recappie_json['Meals'] = meals
    chef_name = get_chef(recappie_details[1])['Name']
    recappie_json['Chef_name'] = chef_name
    recappie_json['Images'] = images_list
    recappie_json['Difficulty_ID'] = difficulty_id
    recappie_json['Favourites'] = favourites
    recent_reviews = conn.execute('SELECT chefs.Name, chefs.Icon, recappie_reviews.Score, recappie_reviews.Review '
                                  'FROM recappie_reviews INNER JOIN chefs ON recappie_reviews.Chef = chefs.ID WHERE '
                                  'Recappie = ? ORDER BY TIME DESC LIMIT 5', (recappie_id,)).fetchall()
    no_of_reviews = 0
    for review in recent_reviews:
        no_of_reviews = no_of_reviews + 1
        r = {}
        r['Chef'] = review[0]
        r['Icon'] = review[1]
        r['Score'] = review[2]
        r['Review'] = review[3]
        label = 'review_'+str(no_of_reviews)
        recappie_json[label] = r
    recappie_json['Reviews'] = no_of_reviews

    recappie_rating = conn.execute('SELECT AVG(Score) FROM recappie_reviews WHERE Recappie = ?', (recappie_id,
                                                                                                  )).fetchone()
    recappie_json['Rating'] = recappie_rating[0]
    return recappie_json

def get_all_recappies():
    logging.debug('Getting all recappies')
    conn = get_db_connection()
    try:
        recappies = conn.execute('SELECT * FROM recappies').fetchall()
    except:
        recappies = {}
    return recappies

def get_chef(chef_id):
    logging.debug('Getting chef from chef_id: ' + str(chef_id))
    conn = get_db_connection()
    #try:
    res = conn.execute('SELECT ID,Name,Icon,Description,Username,Created from chefs WHERE id = ?', (chef_id,)).fetchone()
    chef = {}
    chef['ID'] = res[0]
    chef['Name'] = res[1]
    chef['Icon'] = res[2]
    chef['Description'] = res[3]
    chef['Email'] = res[4]
    chef['Created'] = datetime.datetime.utcfromtimestamp(res[5]).strftime('%d-%m-%Y')
    followers = conn.execute('SELECT ID FROM chef_follows WHERE Chef = ?', (chef_id,)).fetchall()
    chef['Followers'] = len(followers)
    #except:
        #chef = {}
    return chef

def getUnits():
    logging.debug('Getting the available units from the database')
    conn = get_db_connection()
    units = conn.execute('SELECT DISTINCT Unit FROM recappie_ingredients_index ORDER BY Unit ASC').fetchall()
    res = []
    for u in units:
        if str(u[0]).strip() != "":
            r = {}
            r['Name'] = u[0]
            res.append(r)
    return res

def getAllUnits():
    logging.debug('Getting ALL available units from the database')
    conn = get_db_connection()
    units = conn.execute('SELECT DISTINCT Unit FROM recappie_ingredients_index ORDER BY Unit ASC').fetchall()
    res = []
    for u in units:
        res.append(u[0])
    return res

def getAllIngredients():
    logging.debug('Getting all available ingredients from the database')
    conn = get_db_connection()
    ingredients = conn.execute('SELECT DISTINCT Name FROM ingredients ORDER BY Name ASC').fetchall()
    res = []
    for i in ingredients:
        res.append(i[0])
    return res

def getAllCuisine():
    logging.debug('Getting all available cusines from the database')
    conn = get_db_connection()
    cuisine = conn.execute('SELECT DISTINCT Name from cuisine ORDER BY Name ASC').fetchall()
    res = []
    for c in cuisine:
        res.append(c[0])
    return res

def get_difficulty(difficulty_id):
    logging.debug('Getting difficulty from difficulty_id: ' + str(difficulty_id))
    conn = get_db_connection()
    try:
        difficulty = conn.execute('SELECT * from difficulty WHERE id = ?', (difficulty_id,)).fetchone()
    except:
        difficulty = {}
    return difficulty

def get_cuisine(cuisine_id):
    logging.debug('Getting cuisine from cuisine_id: ' + str(cuisine_id))
    conn = get_db_connection()
    try:
        cuisine = conn.execute('SELECT * from cuisine WHERE id = ?', (cuisine_id,)).fetchone()
    except:
        cuisine = {}
    return cuisine

def get_ingredient(ingredient_id):
    logging.debug('Getting ingredient from ingredient_id: ' + str(ingredient_id))
    conn = get_db_connection()
    try:
        ingredient = conn.execute('SELECT * from ingredients WHERE id = ?', (ingredient_id,)).fetchone()
    except:
        ingredient = {}
    return ingredient

def check_valid_recappie_id(recappie_id):
    logging.debug('Checking that ' + str(recappie_id) + ' is a valid potential recappie')
    try:
        if int(recappie_id) > 0:
            return True
        else:
            return False
    except:
        return False

def get_latest_reccapie():
    logging.debug('Getting the ID of the latest recappie')
    conn = get_db_connection()
    latest_reccapie_id = conn.execute('SELECT id from recappies ORDER BY id DESC;').fetchone()
    logging.debug('Latest recappie ID is: ' + str(latest_reccapie_id[0]))
    return latest_reccapie_id

def get_instructions(recappie_id):
    logging.debug('Getting the instructions for recappie: ' + str(recappie_id))
    conn = get_db_connection()
    instructions = {}
    try:
        if check_valid_recappie_id(recappie_id):
            table = 'recappie_instructions_' + str(recappie_id)
            sql = 'SELECT * FROM ' + table + ' ORDER BY id ASC'
            steps = conn.execute(sql).fetchall()
            for step in steps:
                instructions[str(step[0])] = step[1]
    except:
        instructions = '{}'
    return json.dumps(instructions)

def get_instructions_new(recappie_id):
    logging.debug('Getting instructions the NEW way for recappie: ' + str(recappie_id))
    instructions = {}
    try:
        if check_valid_recappie_id(recappie_id):
            conn = get_db_connection()
            steps = conn.execute('SELECT Step,Instruction,Media FROM recappie_instructions_index WHERE Recappie =?',
                     (recappie_id,)).fetchall()
            for step in steps:
                instructions[str(step[0])] = step[1]
                media_key = 'media_' + str(step[0])
                instructions[media_key] = str(step[2])
    except:
        instructions = {}
    return json.dumps(instructions)

# DEPRECATED
def get_recappie_ingredients(recappie_id):
    logging.debug('Getting the ingredients for recappie: ' + str(recappie_id))
    conn = get_db_connection()
    ingredients = {}
    if check_valid_recappie_id(recappie_id):
        table = 'recappie_ingredients_' + str(recappie_id)
        sql = 'SELECT * FROM ' + table + ' ORDER BY id ASC'
        ings = conn.execute(sql).fetchall()
        for ing in ings:
            ingredients[str(ing[1])] = ing[2]
    return json.dumps(ingredients)

def get_ingredients_new(recappie_id):
    logging.debug('Getting the ingredients (NEW METHOD) for recappie: ' + str(recappie_id))
    if check_valid_recappie_id(recappie_id):
        ingredients = []
        conn = get_db_connection()
        ings = conn.execute('SELECT Ingredient, Amount, Unit, Position FROM recappie_ingredients_index WHERE Recappie = ? ORDER BY Position ASC', (recappie_id,)).fetchall()
        for ing in ings:
            ingredient = {}
            ingredient['Ingredient'] = get_ingredient(ing[0])[1]
            ingredient['Amount'] = ing[1]
            ingredient['Unit'] = ing[2]
            ingredients.append(ingredient)
        return ingredients


def get_recappie_meals(recappie_id):
    logging.debug('Getting the meal types associated with recappie ' + str(recappie_id))
    meal_list = []
    conn = get_db_connection()
    meals = conn.execute('SELECT meals.Name FROM meal_index INNER JOIN meals ON meals.ID=meal_index.meal WHERE '
                 'meal_index.Recappie = ?', (recappie_id,)).fetchall()
    for meal in meals:
        meal_list.append(meal['Name'])
    return meal_list



def get_user_login_details(username):
    logging.debug('Retrieving the login details of user: ' + str(username))
    hashed_password = ''
    conn = get_db_connection()
    user = conn.execute('SELECT id, Username,Credentials,Verified FROM chefs WHERE Username = ?', (username,
                                                                                                   )).fetchone()
    if user:
        user_id = user[0]
        username = user[1]
        hashed_password = user[2]
        verified = user[3]
    else:
        username = ''
        user_id = ''

    return user_id,username,hashed_password,verified

# Dependency to get the current user based on the provided token
async def get_current_user(token: str = Depends(oauth2_scheme)):
    async with httpx.AsyncClient() as client:
        response = await client.get(f"http://127.0.0.1:8000/users/me", headers={"Authorization": f"Bearer {token}"})
    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return response.json()

def get_chef_id_from_jwt(jwt):
    decoded = decodeJWT(jwt)
    result = decoded['user_id']
    #print(result)
    return result

def get_my_recappies_new(chef_id):
    logging.debug('Getting the recappies (NEW METHOD) of chef: ' + str(chef_id))
    conn = get_db_connection()
    query = conn.execute('SELECT ID, Media, Title FROM recappies WHERE Chef = ? ORDER BY ID DESC', (chef_id,
                                                                                                    )).fetchall()
    res = []
    for rec in query:
        r = {}
        r['ID'] = rec[0]
        r['Media'] = rec[1]
        r['Title'] = rec[2]
        res.append(r)
    return res

def get_favourites(chef_id):
    logging.debug('Getting the favourite recappies for chef: ' + str(chef_id))
    conn = get_db_connection()
    query = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title, recappies.Chef FROM recappies INNER '
                         'JOIN '
                         'chef_favourites ON recappies.ID = chef_favourites.Recappie WHERE chef_favourites.Chef = ? '
                         'ORDER by chef_favourites.ID DESC', (chef_id,)).fetchall()
    res = []
    for rec in query:
        r = {}
        r['ID'] = rec[0]
        r['Media'] = rec[1]
        r['Title'] = rec[2]
        chef_name = get_chef(rec[3])['Name']
        r['Chef'] = chef_name
        res.append(r)
    return res

def get_followed(chef_id):
    logging.debug('Getting the chefs followed by ' + str(chef_id))
    conn = get_db_connection()
    query = conn.execute('SELECT chefs.ID, chefs.Name, chefs.Icon FROM chefs INNER JOIN chef_follows ON chefs.ID = '
                         'chef_follows.Chef WHERE chef_follows.Follower = ?', (chef_id,)).fetchall()
    res = []
    for rec in query:
        r = {}
        r['ID'] = rec[0]
        r['Name'] = rec[1]
        r['Icon'] = rec[2]
        res.append(r)
    return res

def get_followers(chef_id):
    logging.debug('Getting the chefs following ' + str(chef_id))
    conn = get_db_connection()
    query = conn.execute('SELECT chefs.ID, chefs.Name, chefs.Icon FROM chefs INNER JOIN chef_follows ON chefs.ID = '
                         'chef_follows.Follower WHERE chef_follows.Chef = ?', (chef_id,)).fetchall()
    res = []
    for rec in query:
        r = {}
        r['ID'] = rec[0]
        r['Name'] = rec[1]
        r['Icon'] = rec[2]
        res.append(r)
    return res

def get_blocked(chef_id):
    logging.debug('Getting the chefs blocked by ' + str(chef_id))
    conn = get_db_connection()
    query = conn.execute('SELECT chefs.ID, chefs.Name, chefs.Icon FROM chefs INNER JOIN chef_block ON chefs.ID = '
                         'chef_block.Blocked WHERE chef_block.Chef = ?', (chef_id,)).fetchall()
    res = []
    for rec in query:
        r = {}
        r['ID'] = rec[0]
        r['Name'] = rec[1]
        r['Icon'] = rec[2]
        res.append(r)
    return res

def followChef(chef_id, follower_id):
    logging.debug('Adding a follow for chef ' + str(chef_id) + ' by follower ' + str(follower_id))
    conn = get_db_connection()
    check = conn.execute('SELECT ID FROM chef_follows WHERE Chef = ? AND Follower = ?', (chef_id,
                                                                                         follower_id)).fetchone()
    block = conn.execute('SELECT ID FROM chef_block WHERE Chef = ? AND Blocked = ?', (chef_id, follower_id,)).fetchone()
    if not check:
        if not block:
            conn.execute('INSERT INTO chef_follows (Chef, Follower) VALUES (?,?)', (chef_id, follower_id))
            conn.commit()
    return

def unfollowChef(chef_id, follower_id):
    logging.debug('Removing a follow for chef ' + str(chef_id) + ' by follower ' + str(follower_id))
    conn = get_db_connection()
    conn.execute('DELETE FROM chef_follows WHERE Chef = ? AND Follower = ?', (chef_id, follower_id))
    conn.commit()
    return

def blockChef(chef_id, block_id):
    logging.debug('Putting a block in place. Chef ' + str(block_id) + ' blocked by chef ' + str(chef_id))
    conn = get_db_connection()
    conn.execute('INSERT INTO chef_block (Chef, Blocked) VALUES (?,?)', (chef_id, block_id,))
    conn.commit()
    unfollowChef(chef_id, block_id)
    return

def unblockChef(chef_id, block_id):
    logging.debug('Unblocking... Chef ' + str(block_id) + ' previously blocked by chef ' + str(chef_id))
    conn = get_db_connection()
    conn.execute('DELETE FROM chef_block WHERE Chef = ? AND Blocked = ?', (chef_id, block_id,))
    conn.commit()
    unfollowChef(chef_id, block_id)
    return

def followStatus(chef_id, follower_id):
    logging.debug('Checking whether ' + str(follower_id) + ' is following chef ' + str(chef_id))
    conn = get_db_connection()
    res = conn.execute('SELECT ID FROM chef_follows WHERE Chef = ? AND Follower = ?', (chef_id, follower_id)).fetchone()
    if res:
        return True
    else:
        return False
def addFavourite(chef_id, recappie_id):
    logging.debug('Adding favourite for chef ' + str(chef_id) + ' for recappie ' + str(recappie_id))
    conn = get_db_connection()
    #Check if record already exists
    check = conn.execute('SELECT ID FROM chef_favourites WHERE Chef = ? AND Recappie = ?', (chef_id, recappie_id,
                                                                                            )).fetchone()
    if check:
        return
    else:
        conn.execute('INSERT INTO chef_favourites (Recappie, Chef) VALUES (?,?)', (recappie_id, chef_id))
        conn.commit()
    return

def removeFavourite(chef_id, recappie_id):
    logging.debug('Removing favourite for chef ' + str(chef_id) + ' for recappie ' + str(recappie_id))
    conn = get_db_connection()
    conn.execute('DELETE FROM chef_favourites WHERE Chef = ? AND Recappie = ?', (chef_id, recappie_id,))
    conn.commit()
    return

def checkFavourite(chef_id, recappie_id):
    logging.debug('Checking whether recappie ' + str(recappie_id) + ' is a favourite of chef ' + str(chef_id))
    conn = get_db_connection()
    res = conn.execute('SELECT ID FROM chef_favourites WHERE Chef = ? AND Recappie = ?', (chef_id, recappie_id,
                                                                                          )).fetchone()
    if res:
        return True
    else:
        return False


def getRecentRecappies():
    logging.debug('Getting the last 5 recappies added')
    conn = get_db_connection()
    query = conn.execute('SELECT ID, Media, Title FROM recappies ORDER BY ID DESC LIMIT 4').fetchall()
    res = []
    for rec in query:
        r = {}
        r['ID'] = rec[0]
        r['Media'] = rec[1]
        r['Title'] = rec[2]
        res.append(r)
    return res

def getPopularRecappies():
    logging.debug('Getting the 6 most viewed recappies')
    conn = get_db_connection()
    query1 = conn.execute('SELECT Recappie, count(Recappie) FROM recappie_views_index GROUP BY Recappie ORDER BY '
                          'count(Recappie) DESC LIMIT 20').fetchall()
    res = []
    for recappie in query1:
        query2 = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title, chefs.Name FROM recappies INNER JOIN chefs on recappies.Chef = chefs.ID WHERE recappies.ID=? AND recappies.Title != "New Recappie"', (recappie[0],)).fetchall()

        for rec in query2:
            r = {}
            r['ID'] = rec[0]
            r['Media'] = rec[1]
            r['Title'] = rec[2]
            r['Chef'] = rec[3]
            res.append(r)
    return res

def get_my_recappies(chef_id):
    logging.debug('Getting the recappies of chef: ' + str(chef_id))
    conn = get_db_connection()
    recappies = conn.execute('SELECT * from recappies WHERE Chef = ? ORDER BY ID DESC', (chef_id,)).fetchall()
    return recappies

def is_valid_email(email):
    try:
        validate_email(email)
        return True
    except ValueError:
        return False

def check_username_available(email, username):
    logging.debug('Checking the availability of email / username: ' + str(email) + ' ' + str(username))
    conn = get_db_connection()
    res1 = conn.execute('SELECT id FROM chefs WHERE Name = ?', (username,)).fetchone()
    if res1 == None:
        res2 = conn.execute('SELECT id FROM chefs WHERE Username = ?', (email,)).fetchone()
        if res2 == None:
            return True
    return False


def insert_chef(username, email, hashed_password, code):
    logging.debug('Trying to insert chef with username/email:' + str(username) + ' ' + str(email))
    if is_valid_email(email):
        if check_username_available(email, username):
            conn = get_db_connection()
            conn.execute('INSERT INTO chefs (Username, Credentials, Name, Icon, Description, Verified, Code, Created'
                         ') VALUES (?, ?, ?,?,?,?,?,?)',(email.lower(), hashed_password.decode('utf-8'),username,
                                                        '/images/users/default.png', 'Update your description!', 0,
                                                         code, int(time.time())))
            conn.commit()
            return True
    else:
        return False
def verifyAccount(code):
    logging.debug('Verifying an account code ' + str(code))
    conn = get_db_connection()
    conn.execute('UPDATE chefs SET Verified = 1 WHERE Code = ?', (code,))
    conn.commit()
    return

def updateChefDescription(description, chef_id):
    logging.debug('Updating description of chef ' + str(chef_id) + ' with description: ' + str(description))
    conn = get_db_connection()
    conn.execute('UPDATE chefs set Description = ? WHERE ID = ?', (description, chef_id,))
    conn.commit()
    return

def updateChefIcon(Filename, chef_id):
    destination = str(Filename)
    logging.info('Changing the icon for chef: ' + str(chef_id) + ' to destination ' + str(destination))
    conn = get_db_connection()
    conn.execute('UPDATE chefs set Icon = ? WHERE ID = ?', (destination, chef_id))
    conn.commit()
    return

def updateChefUsername(chef_id, new_username):
    logging.debug('Changing username of chef ' + str(chef_id) + ' to ' + str(new_username))
    conn = get_db_connection()
    username_check = conn.execute('SELECT ID FROM chefs WHERE Name = ?', (new_username,)).fetchone()
    if not username_check:
        conn.execute('UPDATE chefs SET Name = ? WHERE ID = ?', (new_username, chef_id,))
        conn.commit()
    return

def updateRecappieTitle(title, recappie_id):
    logging.debug('Updating title of recappie ' + str(recappie_id) + ' with title: ' + str(title))
    conn = get_db_connection()
    conn.execute('UPDATE recappies SET Title = ? WHERE ID = ?', (title, recappie_id))
    conn.commit()
    return

def updateRecappieDescription(description, recappie_id):
    logging.debug('Updating the description of recappie ' + str(recappie_id) + ' with description ' + description)
    conn = get_db_connection()
    conn.execute('UPDATE recappies SET Description = ? WHERE ID = ?', (description, recappie_id))
    conn.commit()
    return

def updateRecappieTime(time, recappie_id):
    logging.debug('Updating the time of recappie ' + str(recappie_id) + ' to ' + str(time))
    conn = get_db_connection()
    conn.execute('UPDATE recappies SET Time = ? WHERE ID = ?', (time, recappie_id))
    conn.commit()
    return

def updateRecappiePrepTime(Preptime, recappie_id):
    logging.debug('Updating the prep time of recappie ' + str(recappie_id) + ' to ' +str(Preptime))
    conn = get_db_connection()
    conn.execute('UPDATE recappies SET Preptime = ? WHERE ID = ?', (Preptime, recappie_id,))
    conn.commit()
    return

def updateRecappieServes(serves, recappie_id):
    logging.debug('Updating serves value of recappie ' + str(recappie_id) + ' with value: ' + str(serves))
    conn = get_db_connection()
    conn.execute('UPDATE recappies SET Serves = ? WHERE ID = ?', (serves, recappie_id))
    conn.commit()
    return

def updateRecappieDifficulty(difficulty, reccapie_id):
    logging.debug('Updating the difficulty of recappie ' + str(reccapie_id) + ' to difficulty: ' + str(difficulty))
    if difficulty < 1 or difficulty > 3:
        logging.error('Difficulty value not in valid range!')
        return
    else:
        conn = get_db_connection()
        conn.execute('UPDATE recappies SET Difficulty = ? WHERE ID = ?', (difficulty, reccapie_id))
        conn.commit()
        return
def updateRecappieInstructionDEPRECATED(instruction, recappie_id, step):
    logging.debug('Updating instruction step ' + str(step) + ' of recappie ' + str(recappie_id) + ' with value: ' + instruction)
    if step < 1 or step > 10:
        logging.error('Step out of range, cannot update it')
        return
    elif not check_valid_recappie_id(recappie_id):
        return
    else:
        conn = get_db_connection()
        sql = 'UPDATE recappie_instructions_' + str(recappie_id) + ' SET Step = ? WHERE ID = ?'
        conn.execute(sql, (instruction, step))
        conn.commit()
        return

def updateRecappieInstruction(instruction, recappie_id, step):
    logging.debug('Updating instruction step ' + str(step) + ' of recappie ' + str(recappie_id) + ' with value: ' +
                  str(instruction))

    if check_valid_recappie_id(recappie_id):
        #Check is this step already exists - update if so
        conn = get_db_connection()
        test = conn.execute('SELECT ID FROM recappie_instructions_index WHERE Recappie = ? AND Step = ?', (recappie_id,
                                                                                                    step)).fetchone()
        #logging.debug('Result of test:')
        #logging.debug(test)
        if test == None:
            logging.debug('Inserting new value')
            conn.execute('INSERT INTO recappie_instructions_index (Recappie, Step, Instruction) VALUES (?,?,?)',
                         (recappie_id, step, instruction))
            conn.commit()
        else:
            logging.debug('Updating existing step')
            conn.execute('UPDATE recappie_instructions_index SET Instruction = ? WHERE Recappie = ? AND Step = ?',
                         (instruction, recappie_id, step))
            conn.commit()
    return ''

def updateRecappieInstructionSteps(recappie_id, step, number_of_steps):
    logging.debug('Making space for multiple instructions...')
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('UPDATE recappie_instructions_index SET Step = Step + ? WHERE Recappie = ? AND Step > ?',
                     (int(number_of_steps-1), recappie_id, step))
        conn.commit()
    return ''

def deleteRecappieInstruction(recappie_id, step):
    logging.debug('Deleting instruction step ' + str(step) + ' of recappie ' + str(recappie_id))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('DELETE FROM recappie_instructions_index WHERE Recappie = ? AND Step = ?', (recappie_id, step,))
        conn.execute('UPDATE recappie_instructions_index SET Step = Step - 1 WHERE Recappie = ? and Step > ?',
                     (recappie_id, step))
        conn.commit()
    return ''

def deleteRecappieIngredient(recappie_id, position):
    logging.debug('Deleting ingredient position ' + str(position) + ' of recappie ' + str(recappie_id))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('DELETE FROM recappie_ingredients_index WHERE Recappie = ? and Position = ?', (recappie_id,
                                                                                                   position,))
        conn.execute('UPDATE recappie_ingredients_index SET Position = Position - 1 WHERE Recappie = ? AND Position > '
                     '?', (recappie_id, position,))
        conn.commit()
    return ''

def updateRecappieInfluence(recappie_id, Influence):
    logging.debug('Updating the influence value of recappie ' + str(recappie_id))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('UPDATE recappies SET Influence = ? WHERE ID = ?', (Influence, recappie_id))
        conn.commit()
    return ''

def updateRecappieViews(recappie_id):
    logging.debug('Adding a view to recappie ' + str(recappie_id))
    conn = get_db_connection()
    recappie_id = str(recappie_id)
    currentViews = conn.execute('SELECT Views FROM recappie_views_index WHERE Recappie = ?', (recappie_id,)).fetchone()
    newViews = int(currentViews[0] + 1)
    conn.execute('UPDATE recappie_views_index SET Views = ? WHERE Recappie = ?', (newViews, recappie_id))
    conn.commit()
    return newViews

def updateRecappieViewsIndex(recappie_id, chef_id):
    logging.debug('Adding an entry to recappie views index for recappie ' + str(recappie_id))
    conn = get_db_connection()
    t = int(time.time())
    conn.execute('INSERT INTO recappie_views_index (Time, Recappie, Chef) VALUES (?,?,?)', (t, recappie_id, chef_id))
    conn.execute('UPDATE recappies SET Views = Views + 1 WHERE ID = ?', (recappie_id,))
    conn.commit()
    currentViews = conn.execute('SELECT ID FROM recappie_views_index WHERE Recappie = ?', (recappie_id,)).fetchall()
    return len(currentViews)

def addRecappieReview(recappie_id, chef_id, score, review):
    logging.debug('Adding a review for recappie ' + str(recappie_id) + ' by chef ' + str(chef_id))
    conn = get_db_connection()
    t = int(time.time())
    existing = conn.execute('SELECT ID FROM recappie_reviews WHERE Recappie = ? AND Chef = ?', (recappie_id, chef_id,)).fetchone()
    if existing:
        conn.execute("DELETE FROM recappie_reviews WHERE Recappie = ? AND Chef = ?", (recappie_id, chef_id,))
    conn.execute('INSERT INTO recappie_reviews (Time, Recappie, Chef, Score, Review) VALUES (?,?,?,?,?)', (t,recappie_id, chef_id, score, review))
    conn.commit()
    return 'Success'

def checkCuisineExists(cuisine):
    logging.debug('Checking existence of cuisine ' + str(cuisine) + ' in database')
    conn = get_db_connection()
    res = conn.execute('SELECT id,Name FROM cuisine WHERE Name = ?', (cuisine,)).fetchone()
    if res == None:
        return 0
    else:
        return res[0]

def addNewCuisine(cuisine):
    logging.debug('Add new cuisine to the database: ' + str(cuisine))
    conn = get_db_connection()
    conn.execute('INSERT INTO cuisine (Name) VALUES (?)', (cuisine,))
    conn.commit()
    return checkCuisineExists(cuisine)

def updateRecappieCuisine(recappie_id, cuisine_id):
    logging.debug('Updatig the cuisine of recappie ' + str(recappie_id) + ' to ' + str(cuisine_id))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('UPDATE recappies SET Cuisine = ? WHERE ID = ?', (cuisine_id,recappie_id,))
        conn.commit()
    return

def checkIngredientExists(ingredient):
    logging.debug('Checking whether ingredient exists in database: ' + str(ingredient))
    conn = get_db_connection()
    res = conn.execute('SELECT id,Name FROM ingredients WHERE Name = ?', (ingredient.lower(),)).fetchone()
    if res == None:
        logging.debug('Ingredient ' + str(ingredient) + ' did not return an entry')
        return 0
    else:
        return res[0]

def addNewIngredient(ingredient):
    logging.debug('Adding new ingredient to databse: ' + str(ingredient))
    conn = get_db_connection()
    conn.execute('INSERT INTO ingredients (Name) VALUES (?)', (ingredient.lower(),))
    conn.commit()
    return checkIngredientExists(ingredient)

def updateRecappieIngredient(recappie_id, position, ingredient_exists):
    logging.debug('Updating ingredient number ' + str(position) + ' of recappie ' + str(recappie_id) + ' to ' + str(
        ingredient_exists))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        exists = conn.execute('SELECT * FROM recappie_ingredients_index WHERE Recappie = ? AND Position = ?',
                              (recappie_id, position)).fetchone()
        if not exists:
            conn.execute('INSERT INTO recappie_ingredients_index (Recappie, Ingredient, Position, Amount, Unit'
                         ') VALUES (?,?,?,?,?)',
                         (recappie_id, ingredient_exists, position, 0, ' '))
            conn.commit()
        else:
            conn.execute('UPDATE recappie_ingredients_index SET Ingredient = ? WHERE Position = ? AND Recappie = ?', (
            ingredient_exists, position, recappie_id,))
            conn.commit()
        logging.debug('New ingredient committed')
    return

def updateRecappieIngredientAmount(recappie_id, position, Value):
    logging.debug('Updating amount of ingredient ' + str(position) + ' of recappie ' + str(recappie_id) +
                  'to ' + str(Value))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        exists = conn.execute('SELECT * FROM recappie_ingredients_index WHERE Recappie = ? AND Position = ?',
                              (recappie_id, position)).fetchone()
        if not exists:
            conn.execute('INSERT INTO recappie_ingredients_index (Recappie, Amount, Position, Ingredient, Unit'
                         ') VALUES (?,?,'
                         '?, ?,?)',
                         (recappie_id, Value, position, 26, " "))
            conn.commit()
        else:
            conn.execute('UPDATE recappie_ingredients_index SET Amount = ? WHERE Position = ? AND Recappie = ?', (Value,
                                                                                                              position, recappie_id))
            conn.commit()
        logging.debug('New ingredient amount committed')
    return

def updateRecappieIngredientUnit(recappie_id, position, unit):
    logging.debug('Updating unit of ingredient ' + str(position) + ' of recappie ' + str(recappie_id) + ' to ' + str(
        unit))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        exists = conn.execute('SELECT * FROM recappie_ingredients_index WHERE Recappie = ? AND Position = ?',
                              (recappie_id, position)).fetchone()
        if not exists:
            conn.execute('INSERT INTO recappie_ingredients_index (Recappie, Unit, Position, Ingredient, '
                         'Amount) VALUES (?,?,'
                         '?,?,?)',
                         (recappie_id, unit, position, 26, 0))
            conn.commit()
        else:
            conn.execute('UPDATE recappie_ingredients_index SET Unit = ? WHERE Position = ? AND Recappie = ?', (unit,
                                                                                                            position,
                                                                                                            recappie_id))
            conn.commit()
        logging.debug('New ingredient unit committed')
    return

def updateRecappieMedia(recappie_id, chef_id, filename):
    logging.debug('Adding media for recappie ' + str(recappie_id) + ' with filename ' + filename)
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('INSERT INTO recappie_media (Recappie, Chef, Filepath) VALUES (?, ?, ?)', (recappie_id, chef_id,
                                                                                                filename))
        conn.commit()
    return ''

def updateRecappieInstructionMedia(recappie_id, step, filename):
    logging.debug('Adding media for recappie ' + str(recappie_id) + ' (step ' + str(step) + ') with filename ' + str(filename))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('UPDATE recappie_instructions_index SET Media = ? WHERE Recappie = ? AND Step = ?', (filename,  recappie_id, step,))
        conn.commit()
    return ''

def removeMedia(recappie_id, filename):
    logging.debug('Deleting media for recappie ' + str(recappie_id) + ' with path ' + filename)
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('DELETE FROM recappie_media WHERE Recappie = ? AND Filepath = ?', (recappie_id, filename))
        conn.commit()
        full_path = 'frontend/public/' + filename
        logging.debug('Trying to remove file: ' + full_path)
        try:
            os.remove(full_path)
        except:
            pass
    return ''

def updateRecappieIcon(Filename, chef_id_from_token, recappie_id):
    logging.debug('Updating the icon for recappie: ' + str(recappie_id))
    destination = str(Filename)
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute(' UPDATE recappies SET Media = ? WHERE ID = ?', (destination, recappie_id,))
        conn.commit()
    return ''

def check_meal_index_exists(recappie_id, meal_id):
    logging.debug('Checking with meal_id: ' + str(meal_id) + ' is already associated with recappie ' + str(recappie_id))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        res = conn.execute('SELECT ID from meal_index WHERE Meal = ? AND Recappie = ?', (meal_id, recappie_id,
                                                                                         )).fetchone()
        if res is None:
            logging.debug('No association found')
            return False
        else:
            logging.debug('These are already associated')
            return True

def addMealIndex(recappie_id, meal_id):
    logging.debug('Adding a meal index entry between Meal: ' + str(meal_id) + ' and recappie ' + str(recappie_id))
    if check_valid_recappie_id(recappie_id):
        if meal_id > 0 and meal_id < 5:
            conn = get_db_connection()
            conn.execute('INSERT INTO meal_index (Recappie, Meal) VALUES (?, ?)', (recappie_id, meal_id))
            conn.commit()
    return ''

def removeMealIndex(recappie_id, meal_id):
    logging.debug('Removing a meal index entry between Meal: ' + str(meal_id) + ' and recappie ' + str(recappie_id))
    if check_valid_recappie_id(recappie_id):
        conn = get_db_connection()
        conn.execute('DELETE FROM meal_index WHERE Meal = ? AND Recappie = ?', (meal_id, recappie_id,))
        conn.commit()
    return ''

def addNewRecappie(chef_id):
    logging.debug('Adding new recappie for chef' + str(chef_id))
    conn = get_db_connection()
    cursor = conn.cursor()
    # Add new blank entry into the recappies database
    cursor.execute('INSERT INTO recappies (Chef, Media, Time, Preptime, Difficulty, Title, Description, Cuisine, '
                   'Serves) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', (chef_id,"images/recappie_icons/default.png", 0, 0,
                                                                 1,"New Recappie",
                                         "Add a description", 4, 1))
    id = cursor.lastrowid
    conn.commit()
    return id

def deleteRecappie(recappie_id):
    logging.debug('Deleting recappie: ' + str(recappie_id))
    conn = get_db_connection()
    icon = conn.execute('SELECT Media FROM recappies WHERE ID = ?', (recappie_id,)).fetchone()
    if 'default' not in str(icon[0]):
        logging.debug('Deleting icon: ' + str(icon[0]))
        try:
            os.remove('frontend/public/' + icon[0])
        except:
            pass
    conn.execute('DELETE FROM recappies WHERE ID = ?', (recappie_id,))
    files = conn.execute('SELECT Filepath FROM recappie_media WHERE Recappie = ?', (recappie_id,)).fetchall()
    for f in files:
        logging.debug('Removing file: ' + str(f))
        try:
            os.remove('frontend/public/' + f[0])
        except:
            pass
    conn.execute('DELETE FROM recappie_media WHERE Recappie = ?', (recappie_id,))
    conn.execute('DELETE FROM recappie_instructions_index WHERE Recappie = ?', (recappie_id,))
    conn.execute('DELETE FROM recappie_ingredients_index WHERE Recappie = ?', (recappie_id,))
    conn.execute('DELETE FROM meal_index WHERE Recappie = ?', (recappie_id,))
    conn.commit()
    return ''

def deleteChefAccountPermanent(chef_id):
    logging.debug('Deleting chef account with id: ' + str(chef_id))
    conn = get_db_connection()
    conn.execute('DELETE FROM chef_follows WHERE Chef = ?', (chef_id,))
    conn.execute('DELETE FROM chef_favourites WHERE Chef = ?', (chef_id,))
    conn.execute('DELETE FROM chef_block WHERE Chef = ?', (chef_id,))
    conn.execute('DELETE FROM recappie_reviews WHERE Chef = ?', (chef_id,))
    conn.execute('DELETE FROM recappies WHERE Chef = ?', (chef_id,))
    conn.execute('DELETE FROM chefs WHERE ID = ?', (chef_id,))
    conn.commit()
    return ''

def send_email(to_email, subject, template, args):
    logging.debug('Sending email to ' + str(to_email) + ' with template ' + template)
    # Sender's email credentials
    sender_email = "noreply@recappie.com"  # Replace with your email address
    sender_password = "qeqse1-jaXrof-garrot"  # Use getpass to securely input the password

    # Get the HTML content
    if template == "signup.html":
        template = environment.get_template(template).render(chef=args[0], verification_link=args[1])
    elif template == "passwordreset.html":
        template = environment.get_template(template).render()
    elif template == "requestpasswordreset.html":
        template = environment.get_template(template).render(reset_link = args[0])
    elif template == "review.html":
        template = environment.get_template(template).render(recappieName=args[0], recappie_link=args[1], chefName = args[2], Rating=args[3], Review=args[4])
    elif template == "follower.html":
        template = environment.get_template(template).render(follower=args[0])
    elif template == "new-chef.html":
        template = environment.get_template(template).render(chef=args[0])
    else:
        return
    try:
        # Create the MIME object
        message = MIMEMultipart()
        message["From"] = sender_email
        message["To"] = to_email
        message["Subject"] = subject

        # Attach HTML content to the email
        html_part = MIMEText(template, "html")
        message.attach(html_part)

        # Connect to the SMTP server (Gmail in this example)
        with smtplib.SMTP("smtp.ionos.co.uk", 587) as server:
            server.starttls()
            server.login(sender_email, sender_password)

            # Send the email
            server.sendmail(sender_email, to_email, message.as_string())
    except:
        return

def updateChefPassword(chef_id, hashed_password):
    logging.debug('Updating password for chef: ' + str(chef_id))
    try:
        conn = get_db_connection()
        conn.execute('UPDATE chefs SET Credentials = ? WHERE ID = ?', (hashed_password.decode('utf-8'), chef_id))
        conn.commit()
        logging.debug('Password changed for chef: ' + str(chef_id))
        return True
    except:
        return False

def updateChefPasswordFromCode(code, hashed_password):
    logging.debug('Updating password based on code: ' + str(code))
    conn = get_db_connection()
    current_time = int(time.time())
    chef_details = conn.execute('SELECT ID, RecoveryTime FROM chefs WHERE RecoveryCode = ?', (code,)).fetchone()
    if chef_details:
        code_time = int(chef_details[1])
        time_difference = current_time - code_time
        if time_difference > 86400:
            return None
        else:
            chef_id = chef_details[0]
            conn.execute('UPDATE chefs SET Credentials = ? WHERE ID = ?', (hashed_password.decode(
                'utf-8'), chef_id,))
            conn.execute('UPDATE chefs SET RecoveryCode = ? WHERE ID = ?', ('', chef_id,))
            conn.commit()
            logging.debug('Password changed for chef: ' + str(chef_id))
            return chef_id
    else:
        return None

def requestPasswordReset(email, code):
    logging.debug('Requesting a password reset for email: ' + str(email) + ' with code ' + str(code))
    request_time = int(time.time())
    conn = get_db_connection()
    conn.execute('UPDATE chefs SET RecoveryCode = ? WHERE Username = ?', (code,email,))
    conn.execute('UPDATE chefs SET RecoveryTime = ? WHERE Username = ?', (request_time, email,))
    conn.commit()
    logging.debug('Added a recovery code for email ' + str(email))
    return

def getEmailFromChefId(chef_id):
    try:
        conn = get_db_connection()
        res = conn.execute('SELECT Username FROM chefs WHERE ID = ?', (chef_id,)).fetchone()
        return res
    except:
        return None

def check_access_to_recappie(chef_id, recappie_id):
    logging.debug('Checking that chef ' + str(chef_id) + ' owns recappie' + str(recappie_id))
    try:
        conn = get_db_connection()
        chef_should_be = conn.execute('Select Chef FROM recappies WHERE ID = ?', (recappie_id,)).fetchone()[0]
        if int(chef_should_be) == int(chef_id):
            return 1
        else:
            return 0
    except:
        return 0

def prepareSearchResult(rec):
    r = {}
    r['ID'] = rec[0]
    r['Media'] = rec[1]
    r['Title'] = rec[2]
    if len(rec) > 3:
        r['Chef'] = rec[3]
    else:
        chef_id = get_recappie_better(rec[0])['Chef']
        chef_name = get_chef(chef_id)['Name']
        r['Chef'] = chef_name
    r['Type'] = 'recappie'
    return r

def prepareChefSearchResult(rec):
    r = {}
    r['ID'] = rec[0]
    r['Media'] = rec[1]
    r['Title'] = rec[2]
    r['Chef'] = rec[3]
    r['Type'] = 'chef'
    return r

def orderSearchResults(res):
    conn = get_db_connection()
    with_views = []
    without_views = []
    for rec in res:
        v = conn.execute('SELECT ID FROM recappie_views_index WHERE Recappie = ?', (rec['ID'],)).fetchall()
        if v:
            rec['Views'] = len(v)
            with_views.append(rec)
        else:
            without_views.append(rec)
    sorted_with_views = sorted(with_views, key=lambda x: x['Views'], reverse=True)
    for r in without_views:
        sorted_with_views.append(r)
    return sorted_with_views

def recappieSearch(query):
    if len(query) < 3:
        return []
    else:
        try:
            conn = get_db_connection()
            query = '%' + query + '%';
            #Search in title
            results = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title, chefs.Name FROM recappies '
                                   'INNER JOIN chefs ON recappies.Chef = chefs.ID WHERE '
                                   'recappies.Title LIKE ?', (query,)).fetchall()
            res = []
            for rec in results:
                r = prepareSearchResult(rec)
                res.append(r)
            #Search in recappie description
            results2 = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title, chefs.Name FROM recappies INNER JOIN chefs ON recappies.Chef = chefs.ID WHERE '
                                    'recappies.Description LIKE ?', (query,)).fetchall()
            for rec in results2:
                r = prepareSearchResult(rec)
                if r not in res:
                    res.append(r)
            #Search in chef name - currently no way to order this in a sensible way, perhaps need some idea of chef
            # rankings?
            results3 = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title, chefs.Name FROM recappies '
                                    'INNER JOIN '
                                    'chefs ON recappies.Chef = chefs.ID WHERE chefs.Name LIKE ? ORDER BY recappies.ID DESC', (query,)).fetchall()
            for rec in results3:
                r = prepareSearchResult(rec)
                if r not in res:
                    res.append(r)
            #Search on cuisine
            results4 = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title FROM recappies INNER JOIN '
                                    'cuisine ON recappies.Cuisine = cuisine.ID WHERE cuisine.Name LIKE ? ORDER BY '
                                    'recappies.ID DESC', (query,)).fetchall()
            for rec in results4:
                r = prepareSearchResult(rec)
                if r not in res:
                    res.append(r)
            # Put meal type in here - requires a more complex query as data stored in meal_index table
            meal_matches = conn.execute('SELECT ID FROM meals WHERE Name LIKE ?', (query,)).fetchall()
            meal_list = []
            for meal in meal_matches:
                meal_list.append(meal[0])
            for meal_id in meal_list:
                results5 = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title FROM recappies INNER '
                                        'JOIN meal_index ON recappies.ID = meal_index.Recappie WHERE meal_index.Meal = ? ', (meal_id,)).fetchall()
                for rec in results5:
                    r = prepareSearchResult(rec)
                    if r not in res:
                        res.append(r)
            #Search in instructions
            results6 = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title FROM recappies INNER JOIN '
                                    'recappie_instructions_index ON recappies.ID = '
                                    'recappie_instructions_index.Recappie WHERE '
                                    'recappie_instructions_index.Instruction LIKE ? '
                                    'ORDER BY recappies.ID DESC', (query,)).fetchall()
            for rec in results6:
                r = prepareSearchResult(rec)
                if r not in res:
                    res.append(r)
             # Search in influence
            results7 = conn.execute('SELECT recappies.ID, recappies.Media, recappies.Title, chefs.Name FROM '
                                    'recappies INNER JOIN chefs on recappies.Chef = chefs.ID WHERE '
                                    'recappies.Influence LIKE ?', (query,)).fetchall()
            for rec in results7:
                r = prepareSearchResult(rec)
                if r not in res:
                    res.append(r)

            sorted_res = orderSearchResults(res)
            chef_results = []
            results8 = conn.execute('SELECT ID, Icon, Name, Description FROM chefs WHERE Name LIKE ?', (query,
                                                                                                        )).fetchall()
            for rec in results8:
                r = prepareChefSearchResult(rec)
                chef_results.append(r)
            results9 = conn.execute('SELECT ID, Icon, Name, Description FROM chefs WHERE Description LIKE ?', (query,
                                                                                                               )).fetchall()
            for rec in results9:
                r = prepareChefSearchResult(rec)
                if r not in chef_results:
                    chef_results.append(r)
            combined_res = []
            for r in chef_results:
                combined_res.append(r)
            for s in sorted_res:
                combined_res.append(s)
            return combined_res
        except:
            return []

def checkUsername(username):
    conn = get_db_connection()
    u = conn.execute('SELECT ID FROM chefs WHERE Name = ?', (username,)).fetchall()
    if len(u) != 0:
        return 'Username taken'
    else:
        return 'Username available'