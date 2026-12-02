"""Run the Flask application with Waitress for Windows-friendly hosting."""
import os
from waitress import serve

from app import app


if __name__ == '__main__':
    serve(app, host='0.0.0.0', port=int(os.environ.get('PORT', '8000')))
