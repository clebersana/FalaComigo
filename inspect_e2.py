from gradio_client import Client

c = Client("mrfakename/E2-F5-TTS")
info = c.view_api(return_format="dict")

for name, spec in info["named_endpoints"].items():
    print("ENDPOINT:", name)
    for p in spec["parameters"]:
        print("  PARAM:", p.get("label"), "| type:", p.get("type", {}).get("type"), "| default:", p.get("default"))
