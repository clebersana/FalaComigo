from gradio_client import Client
import sys

def test_space(space_name):
    print(f"Testing space: {space_name}")
    try:
        client = Client(space_name)
        print("Connected successfully!")
        client.view_api()
        return True
    except Exception as e:
        print(f"Failed: {e}")
        return False

if __name__ == "__main__":
    spaces = [
        "mrfakename/E2-F5-TTS",
        "mrfakename/F5-TTS",
        "coqui/xtts-v2",
        "myshell-ai/OpenVoice"
    ]
    for s in spaces:
        print("---")
        test_space(s)
