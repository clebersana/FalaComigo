import os
import asyncio
import edge_tts
from gradio_client import Client, handle_file

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "sounds", "test_audio")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Phrases to generate for testing
TEST_PHRASES = [
    ("elogio_parabens", "Parabéns! Você conseguiu!"),
    ("elogio_arrasou", "Arrasou! Muito bem!"),
    ("roupas_instrucao", "Vista o boneco! Arraste uma roupa até o corpo!"),
    ("formas_instrucao", "Mova a forma até o lugar certo!"),
    ("silaba_morango", "Mo-ran-go! Morango!"),
    ("silaba_banana", "Ba-na-na! Banana!"),
    ("numero_1", "Número um!"),
    ("sala_nivel1", "Veja como está o tempo lá fora hoje!")
]

# Generate with EdgeTTS voices (Francisca, Thalia, Elza)
async def generate_edge_tests():
    voices = ["pt-BR-FranciscaNeural", "pt-BR-ThaliaNeural", "pt-BR-ElzaNeural"]
    for v in voices:
        v_clean = v.replace("pt-BR-", "").replace("Neural", "")
        for key, text in TEST_PHRASES:
            outfile = os.path.join(OUTPUT_DIR, f"{key}_{v_clean}.mp3")
            print(f"Generating {outfile} with {v}...")
            communicate = edge_tts.Communicate(text, v, rate="+0%", pitch="+0Hz")
            await communicate.save(outfile)

print("--- Generating EdgeTTS Neural Test Samples ---")
asyncio.run(generate_edge_tests())

# Try F5-TTS / XTTS Space if available
print("\n--- Trying F5-TTS Voice Cloning for Test Samples ---")
ref_audio = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "sounds", "madrinha", "elogio_otimo.mp3")

f5_spaces = ["SWivid/F5-TTS", "Pendul/F5-TTS", "subasis/F5-TTS", "coqui/xtts-v2"]

for space in f5_spaces:
    print(f"Trying space {space}...")
    try:
        c = Client(space, verbose=False)
        for key, text in TEST_PHRASES[:3]: # test first 3
            outfile = os.path.join(OUTPUT_DIR, f"{key}_cloned_F5.mp3")
            print(f"  Cloning '{key}' via {space}...")
            res = c.predict(
                ref_audio=handle_file(ref_audio),
                ref_text="Ótimo!",
                gen_text=text,
                remove_silence=True,
                api_name="/predict"
            )
            filepath = res[0] if isinstance(res, (list, tuple)) else res
            import shutil
            shutil.copy(filepath, outfile)
            print(f"  ✅ Saved cloned sample to {outfile}")
        break # stop if success
    except Exception as e:
        print(f"  ❌ Space {space} failed: {str(e)[:80]}")

print("\nFinished generating test samples in:", OUTPUT_DIR)
