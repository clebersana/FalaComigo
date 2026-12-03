import os
import urllib.request
import json
from gradio_client import Client, handle_file

url = "https://huggingface.co/api/spaces?search=TTS&limit=30"
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})

spaces_to_test = [
    "coqui/xtts-v2",
    "f5-tts/F5-TTS",
    "SWivid/F5-TTS",
    "Pendul/F5-TTS",
    "subasis/F5-TTS",
    "amitlevy/F5-TTS",
    "asapp/F5-TTS"
]

try:
    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read().decode())
        for s in data:
            if 'f5' in s['id'].lower() or 'xtts' in s['id'].lower() or 'clone' in s['id'].lower():
                spaces_to_test.append(s['id'])
except Exception as e:
    print("Search error:", e)

spaces_to_test = list(dict.fromkeys(spaces_to_test))
print(f"Testing {len(spaces_to_test)} candidate spaces...")

ref_audio = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "sounds", "madrinha", "elogio_otimo.mp3")

for space in spaces_to_test:
    print(f"\n[Testing] {space}...")
    try:
        c = Client(space, verbose=False)
        api = c.view_api(return_format="dict")
        endpoints = list(api.get("named_endpoints", {}).keys())
        print(f"  Connected! Endpoints: {endpoints}")
    except Exception as e:
        print(f"  Failed: {str(e)[:80]}")
