from gradio_client import Client

for space in ["mrfakename/F5-TTS", "coqui/xtts-v2"]:
    try:
        c = Client(space)
        print(f"=== {space} ===")
        print(c.view_api(return_format="dict"))
    except Exception as e:
        print(f"Error {space}: {e}")
