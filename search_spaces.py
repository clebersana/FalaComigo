import urllib.request
import json

# Search HuggingFace spaces for F5-TTS
url = "https://huggingface.co/api/spaces?search=F5-TTS&limit=10"
try:
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req) as response:
        data = json.loads(response.read().decode())
        print("Found Spaces:")
        for space in data:
            print(f"- {space['id']} (likes: {space.get('likes', 0)})")
except Exception as e:
    print(f"Error searching HF: {e}")
