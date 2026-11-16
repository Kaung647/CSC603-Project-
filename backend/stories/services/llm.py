import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

# 1. Create the client using the key from the environment

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"),
                      http_options=types.HttpOptions(timeout=30000))

MODEL = "gemini-3.5-flash-lite"

def generate(prompt,json_mode= False):
    config = types.GenerateContentConfig(response_mime_type="application/json") if json_mode else None
    response = client.models.generate_content(model=MODEL, contents=prompt, config=config)
    return response.text