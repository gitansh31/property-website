"""Local site and enquiry handler. Python 3.10+, no package installation."""
import json
import os
import re
import smtplib
import ssl
import threading
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from email.message import EmailMessage
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / 'public'
INBOX = ROOT / 'private' / 'enquiries.jsonl'
PORT = int(os.getenv('PORT', '8765'))
BASE = os.getenv('SITE_URL', f'http://127.0.0.1:{PORT}').rstrip('/')
MAIL = os.getenv('DELIVERY', 'local') == 'smtp'
if MAIL:
    for key in ('SMTP_HOST','SMTP_USER','SMTP_PASSWORD','SMTP_FROM','ENQUIRY_TO'):
        if not os.getenv(key):
            raise SystemExit('Missing setting ' + key)
if os.getenv('SITE_URL') and (not MAIL or not re.fullmatch(r'https://[a-zA-Z0-9.-]+', BASE)):
    raise SystemExit('Use SMTP and an HTTPS domain for a public URL.')
lock = threading.Lock()
attempts = defaultdict(deque)


def limited(ip):
    now = time.monotonic()
    with lock:
        queue = attempts[ip]
        while queue and queue[0] < now - 60:
            queue.popleft()
        if len(queue) >= 8:
            return True
        queue.append(now)
        return False


def validate(fields):
    errors = {}
    if not 1 <= len(fields['name']) <= 100:
        errors['name'] = 'Enter a name of up to 100 characters.'
    number = fields['phone']
    if not re.fullmatch(r'\+?[0-9 -]{7,25}', number) or not 7 <= sum(c.isdigit() for c in number) <= 15:
        errors['phone'] = 'Enter a phone number with 7 to 15 digits.'
    if fields['interest'] not in ('Buy','Sell','Rent','Invest','Advisory','Other'):
        errors['interest'] = 'Choose an interest.'
    address = fields['email']
    if address and (len(address)>254 or not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+',address)):
        errors['email'] = 'Check your email address.'
    if len(fields['message']) > 2000:
        errors['message'] = 'Please use up to 2,000 characters.'
    return errors


def deliver(fields):
    if not MAIL:
        with lock:
            INBOX.parent.mkdir(mode=0o700, exist_ok=True)
            with INBOX.open('a', encoding='utf-8') as inbox:
                inbox.write(json.dumps(dict(received=datetime.now(timezone.utc).isoformat(), **fields), ensure_ascii=False)+'\n')
        return 'Preview enquiry saved on this computer. No email was sent.'
    msg = EmailMessage()
    msg['From'] = os.environ['SMTP_FROM']
    msg['To'] = os.environ['ENQUIRY_TO']
    msg['Subject'] = 'Property enquiry | ' + fields['interest']
    msg.set_content('\n'.join(f'{k.title()}: {v}' for k,v in fields.items()))
    with smtplib.SMTP_SSL(os.environ['SMTP_HOST'], int(os.getenv('SMTP_PORT','465')),
                          timeout=10, context=ssl.create_default_context()) as smtp:
        smtp.login(os.environ['SMTP_USER'],os.environ['SMTP_PASSWORD'])
        smtp.send_message(msg)
    return 'Thank you. Your enquiry has been sent to Devendra.'


class Handler(BaseHTTPRequestHandler):
    def send(self, status, data, mime='text/html; charset=utf-8'):
        if isinstance(data, str):
            data = data.encode()
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Cache-Control','no-store' if self.command == 'POST' else 'no-cache')
        if not os.getenv('SITE_URL'):
            self.send_header('X-Robots-Tag','noindex')
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(data)

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/received':
            return self.send(200,page('Thank you. Your enquiry has been sent to Devendra.' if MAIL else 'Preview enquiry saved locally. No email was sent.'))
        if path == '/sitemap.xml':
            return self.send(200,f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>{BASE}/</loc></url><url><loc>{BASE}/public/why-choose-us.html</loc></url></urlset>', 'application/xml')
        if path == '/robots.txt':
            return self.send(200, f'User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n' if os.getenv('SITE_URL') else 'User-agent: *\nDisallow: /\n', 'text/plain')
        if path in ('/', '/index.html'):
            html = (ROOT/'index.html').read_text(encoding='utf-8')
            html = html.replace('class="enquiry-fields" disabled', 'class="enquiry-fields"').replace('class="email-fallback"', 'class="email-fallback" hidden')
            html = html.replace('content="public/assets/share.jpg"', f'content="{BASE}/public/assets/share.jpg"')
            html = html.replace('</head>', f'<link rel="canonical" href="{BASE}/"><meta property="og:url" content="{BASE}/"></head>')
            if not MAIL:
                html = html.replace('</p>\n      <button class="mag', ' Local preview saves entries on this device only.</p>\n      <button class="mag')
            return self.send(200,html)
        # Keep legacy asset URLs working without serving the repository root.
        relative = path.removeprefix('/public/').lstrip('/')
        file = (PUBLIC / relative).resolve()
        if not file.is_relative_to(PUBLIC) or not file.is_file():
            return self.send(404,(PUBLIC/'404.html').read_bytes())
        self.send(200,file.read_bytes(),guess_type(file.name)[0] or 'application/octet-stream')

    def respond(self, status, message, errors=None):
        if 'application/json' in self.headers.get('Accept',''):
            return self.send(status,json.dumps(dict(ok=status==200,message=message,errors=errors)),'application/json')
        if status == 200:
            self.send_response(303)
            self.send_header('Location','/received')
            self.end_headers()
            return
        details = ' '.join((errors or {}).values())
        self.send(status, page(message+' '+details+' Use your browser’s Back button to edit your enquiry.'))

    def do_POST(self):
        if self.path != '/enquiries':
            return self.respond(404,'Page not found.')
        if self.headers.get('Sec-Fetch-Site') == 'cross-site' or self.headers.get_content_type() != 'application/x-www-form-urlencoded':
            return self.respond(403,'Please use the enquiry form.')
        if limited(self.client_address[0]):
            return self.respond(429,'Too many attempts. Please try again in a minute.')
        try:
            size = int(self.headers.get('Content-Length','0'))
            if not 0 < size < 32768:
                return self.respond(413,'Check your message length.')
            data = dict(parse_qsl(self.rfile.read(size).decode(),max_num_fields=10))
        except ValueError:
            return self.respond(400,'Invalid form data.')
        if data.get('website'):
            return self.respond(400,'Invalid submission.')
        fields = {k:data.get(k,'').strip() for k in ('name','phone','interest','email','message')}
        errors = validate(fields)
        if errors:
            return self.respond(422,'Check your entries.',errors)
        try:
            message = deliver(fields)
        except (OSError, ValueError, smtplib.SMTPException):
            return self.respond(503,'Delivery failed. Please retry or call Devendra.')
        self.respond(200,message)


def page(message):
    return f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Enquiry | Devendra Pujari</title><link rel="stylesheet" href="/style.css"><body class="dark">
<main class="wrap section"><h2>{escape(message)}</h2><a href="/#contact">Return to contact</a> · <a href="tel:+919926841419">Call Devendra</a> · <a href="https://wa.me/919926841419">WhatsApp</a></main></body></html>'''


if __name__ == '__main__':
    os.umask(0o077)
    with ThreadingHTTPServer(('127.0.0.1',PORT), Handler) as server:
        print('Serving',BASE,flush=True)
        server.serve_forever()
