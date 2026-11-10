import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

# 1. Create the client using the key from the environment

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

MODEL = "gemini-3.5-flash-lite"

def generate(prompt):
    response = client.models.generate_content(model=MODEL, contents=prompt)
    return response.text