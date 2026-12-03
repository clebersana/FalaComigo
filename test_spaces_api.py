from gradio_client import Client

for space in ["mrfakename/E2-F5-TTS", "trieste/SWivid-F5-TTS"]:
    print(f"\n--- Testing {space} ---")
    try:
        c = Client(space)
        print(f"Connected to {space}!")
        api = c.view_api(return_format="dict")
        print("Named:", list(api.get("named_endpoints", {}).keys()))
        print("Unnamed:", list(api.get("unnamed_endpoints", {}).keys()))
        # Print input structure of first named or unnamed endpoint
        for ep, details in api.get("named_endpoints", {}).items():
            print(f"Endpoint {ep}: {[p['label'] for p in details['parameters']]}")
    except Exception as e:
        print(f"Failed {space}: {e}")
