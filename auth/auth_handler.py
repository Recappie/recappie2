import time
from typing import Dict
import jwt
#from decouple import config
import configparser
from cryptography.fernet import Fernet

config = configparser.ConfigParser()
config.read('./auth/config.ini')
config.sections()
JWT_SECRET = config['recappie.com']['JWT_SECRET']
JWT_ALGORITHM = config['recappie.com']['JWT_ALGORITHM']

key = Fernet.generate_key()
fernet = Fernet(key)

def token_response(token: str):
    return {
        "access_token": token
    }

def signJWT(user_id: str) -> Dict[str, str]:
    payload = {
        "user_id": user_id,
        "expires": int(time.time()) + 2592000
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    #enc_token = fernet.encrypt(token.encode())
    return token_response(token)

def decodeJWT(token: str) -> dict:
    try:
        #token = fernet.decrypt(enc_token.encode()).decode()
        decoded_token = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return decoded_token if decoded_token["expires"] >= time.time() else None
    except:
        return {}