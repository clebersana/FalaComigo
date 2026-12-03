import json
from gradio_client import Client

c = Client("mrfakename/E2-F5-TTS")
info = c.view_api(return_format="dict")
print(json.dumps(info, indent=2))
