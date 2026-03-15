import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication
from email import encoders
from getpass import getpass  # Use for securely inputting the password
from jinja2 import Environment, FileSystemLoader
import sys

from recappie import *

environment = Environment(loader=FileSystemLoader("emailTemplates/"))

if len(sys.argv) != 3:
    print("usage: sendEmail.py <Subject> <HTML template>")
    exit()

def send_email(to_email, subject, template, username):
    # Sender's email credentials
    sender_email = "noreply@recappie.com"  # Replace with your email address
    sender_password = "qeqse1-jaXrof-garrot"  # Use getpass to securely input the password

    # Get the HTML content
    template = environment.get_template(template).render(chef=username)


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
    return

def get_all_users():
    conn = get_db_connection()
    chefs = []
    res = conn.execute("SELECT Username, Name FROM chefs WHERE Verified = 1").fetchall()
    for r in res:
        c = {}
        c['email'] = r[0]
        c['username'] = r[1]
        chefs.append(c)
    return chefs

if __name__=="__main__":
    # Example usage
    email_subject = sys.argv[1]
    template = sys.argv[2]

    chefs = get_all_users()
    print(chefs)

    for chef in chefs:
        send_email(chef['email'], sys.argv[1], sys.argv[2], chef['username'])
    print('Emails should have been sent!')
