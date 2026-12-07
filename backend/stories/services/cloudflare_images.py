import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / '.env')
load_dotenv(BACKEND_DIR.parent / '.env')

MODEL = '@cf/black-forest-labs/flux-1-schnell'


class CloudflareImageError(Exception):
    pass


def generate_image(prompt, steps=4):
    account_id = os.getenv('CLOUDFLARE_ACCOUNT_ID')
    api_token = os.getenv('CLOUDFLARE_API_TOKEN')
    if not account_id or not api_token:
        raise CloudflareImageError('Cloudflare image generation is not configured.')

    # Put the visual requirements first so they survive the model's prompt limit.
    clean_prompt = (
        'Single cinematic illustration for a professionally illustrated novel. '
        'One coherent scene, no collage or multi-panel layout. '
        'No text, letters, numbers, subtitles, speech bubbles, signage, '
        'watermarks, borders, logos, or typography. '
        'Show only the scene described here: ' + str(prompt).strip()
    )[:2048]

    try:
        step_count = max(1, min(int(steps), 8))
    except (TypeError, ValueError):
        step_count = 4

    url = (
        f'https://api.cloudflare.com/client/v4/accounts/'
        f'{account_id}/ai/run/{MODEL}'
    )
    try:
        response = httpx.post(
            url,
            headers={
                'Authorization': f'Bearer {api_token}',
                'Content-Type': 'application/json',
            },
            json={'prompt': clean_prompt, 'steps': step_count},
            timeout=120,
        )
        response.raise_for_status()
        data = response.json()
    except httpx.HTTPStatusError as error:
        raise CloudflareImageError(
            f'Cloudflare error {error.response.status_code}: '
            f'{error.response.text[:300]}'
        ) from error
    except (httpx.HTTPError, ValueError) as error:
        raise CloudflareImageError('Cloudflare image generation failed.') from error

    image = data.get('result', {}).get('image') if isinstance(data, dict) else None
    if not image:
        raise CloudflareImageError('Cloudflare returned no image data.')
    return f'data:image/jpeg;base64,{image}'
