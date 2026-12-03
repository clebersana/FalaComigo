import os
import shutil
from gradio_client import Client, handle_file

c = Client("mrfakename/E2-F5-TTS")

ref_audio = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "sounds", "madrinha", "elogio_otimo.mp3")
output_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "test_cloned", "teste_madrinha.wav")

os.makedirs(os.path.dirname(output_path), exist_ok=True)

print("🎙️ Starting E2-F5-TTS voice synthesis...")
result = c.predict(
    ref_audio=handle_file(ref_audio),
    ref_text="Ótimo!",
    gen_text="Muito bem! Você completou a atividade com sucesso!",
    remove_silence=True,
    api_name="/predict"
)

print("Result from HF:", result)
generated_file = result[0] if isinstance(result, (list, tuple)) else result

shutil.copy(generated_file, output_path)
print(f"🎉 Generated audio saved to: {output_path}")
