import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication
from email import encoders
from getpass import getpass  # Use for securely inputting the password
from jinja2 import Environment, FileSystemLoader
import sys

environment = Environment(loader=FileSystemLoader("emailTemplates/"))

if len(sys.argv) != 5:
    print("usage: sendEmail.py <Recipient> <Subject> <HTML template> <Username>")
    exit()

def send_email(to_email, subject, template, username):
    # Sender's email credentials
    sender_email = "noreply@recappie.com"
    sender_password = "qeqse1-jaXrof-garrot"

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

    print("Email sent successfully!")

# Example usage
recipient_email = sys.argv[1]
email_subject = sys.argv[2]
send_email(recipient_email, email_subject, sys.argv[3], sys.argv[4])
