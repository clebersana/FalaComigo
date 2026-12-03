import json
from gradio_client import Client

c = Client("mrfakename/E2-F5-TTS")
info = c.view_api(return_format="dict")

with open("e2_api_utf8.json", "w", encoding="utf-8") as f:
    json.dump(info, f, indent=2)

print("Saved e2_api_utf8.json successfully!")
