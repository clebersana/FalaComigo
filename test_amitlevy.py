import os
import json
from gradio_client import Client, handle_file

space = "amitlevy/F5-TTS"
print(f"Connecting to {space}...")
c = Client(space)

info = c.view_api(return_format="dict")
print("Endpoints:", list(info.get("named_endpoints", {}).keys()))

for ep_name, ep_data in info.get("named_endpoints", {}).items():
    print(f"Endpoint {ep_name}:")
    for p in ep_data.get("parameters", []):
        print("  -", p.get("parameter_name"), "(label:", p.get("label"), ")")
