"""
Usa o F5-TTS space que já funciona no projeto para auto-transcrever os áudios.
O F5-TTS transcreve automaticamente o áudio de referência quando ref_text_lit é vazio.
Enviamos um texto curto genérico para fazer o modelo transcrever o ref_audio.
"""
import os
import glob
import time
from gradio_client import Client, handle_file

AUDIO_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "sounds", "madrinha2")
audio_files = sorted(glob.glob(os.path.join(AUDIO_DIR, "*.ogg")))
print(f"Encontrados {len(audio_files)} arquivos\n")

print("Conectando ao F5-TTS...")
try:
    client = Client("mrfakename/F5-TTS")
    print("Conectado!\n")
    
    # Primeiro vamos ver a API disponível
    api = client.view_api(return_format="dict")
    print("Endpoints disponíveis:", list(api.get("named_endpoints", {}).keys()))
    print("Endpoints sem nome:", list(api.get("unnamed_endpoints", {}).keys()))
    
except Exception as e:
    print(f"Erro ao conectar: {e}")
    exit(1)

results = {}
for i, audio_path in enumerate(audio_files):
    filename = os.path.basename(audio_path)
    print(f"\n[{i+1}/12] {filename}")
    
    try:
        # Usa o endpoint /infer com ref_text vazio para obter transcrição automática
        result = client.predict(
            ref_audio_orig=handle_file(audio_path),
            ref_text_lit="",  # vazio = transcrição automática
            gen_text_lit="Olá",  # texto genérico curto
            model_choice="F5-TTS",
            remove_silence=False,
            cross_fade_duration=0.15,
            speed=1.0,
            api_name="/infer"
        )
        
        # result é tipicamente (audio_path, ref_text_transcribed)
        print(f"  Resultado bruto: {type(result)} -> {result}")
        if isinstance(result, (list, tuple)):
            for j, item in enumerate(result):
                print(f"  [item {j}]: {type(item).__name__} = {str(item)[:200]}")
        results[filename] = str(result)
        
    except Exception as e:
        print(f"  ERRO: {e}")
        results[filename] = f"ERRO: {e}"
    
    time.sleep(2)  # evita rate limiting

print("\n" + "="*60)
print("RESULTADOS:")
for f, t in results.items():
    print(f"{f}: {t[:200]}")
