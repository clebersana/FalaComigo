import sys
from gradio_client import Client

spaces = [
    "mrfakename/F5-TTS",
    "SWTTS/F5-TTS",
    "subasis/F5-TTS",
    "coqui/xtts-v2",
    "ResembleAI/Watermark-Detection"
]

for space in spaces:
    print(f"\n=== Inspecting {space} ===")
    try:
        c = Client(space)
        print("Connected!")
        api = c.view_api(return_format="dict")
        named = list(api.get("named_endpoints", {}).keys())
        unnamed = list(api.get("unnamed_endpoints", {}).keys())
        print(f"Named endpoints: {named}")
        print(f"Unnamed endpoints: {unnamed}")
    except Exception as e:
        print(f"Error: {e}")
