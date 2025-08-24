import os
import logging
from flask import Flask, render_template

# Set up logging for production
logging.basicConfig(level=logging.INFO)

# Create the app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "your-production-secret-key-here")

@app.route('/')
def index():
    return render_template('index.html')

if __name__ == '__main__':
    # Use environment PORT for Render deployment
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_ENV') == 'development'
    app.run(host='0.0.0.0', port=port, debug=debug)
