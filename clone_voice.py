"""
Script de Clonagem de Voz Gratuito (F5-TTS via HuggingFace Spaces)
Fala Comigo v0.1.1

Uso:
python clone_voice.py --audio "caminho/para/audio_madrinha.mp3" --text "Muito bem!" --output "assets/sounds/muito_bem.mp3"
"""

import sys
import os
import argparse
from gradio_client import Client, handle_file

def clone_voice(audio_file, target_text, output_file, ref_text=""):
    print(f"🎙️ Clonando voz usando: {audio_file}")
    print(f"💬 Texto de destino: \"{target_text}\"")
    
    if not os.path.exists(audio_file):
        print(f"❌ Erro: Arquivo de áudio de referência '{audio_file}' não foi encontrado.")
        return False

    try:
        print("⚡ Conectando ao servidor F5-TTS...")
        client = Client("mrfakename/F5-TTS")
        
        print("⏳ Sintetizando áudio com a voz clonada...")
        result = client.predict(
            ref_audio_orig=handle_file(audio_file),
            ref_text_lit=ref_text, # se vazio o modelo transcreve automaticamente
            gen_text_lit=target_text,
            model_choice="F5-TTS",
            remove_silence=True,
            cross_fade_duration=0.15,
            speed=1.0,
            api_name="/infer"
        )
        
        # result retorna uma tupla ou caminho para o arquivo de áudio gerado
        generated_audio_path = result[0] if isinstance(result, (tuple, list)) else result
        print(f"✅ Áudio gerado em: {generated_audio_path}")
        
        # Copia para o destino final
        os.makedirs(os.path.dirname(os.path.abspath(output_file)), exist_ok=True)
        import shutil
        shutil.copy(generated_audio_path, output_file)
        print(f"🎉 Salvo com sucesso em: {output_file}")
        return True

    except Exception as e:
        print(f"❌ Erro durante a sintese: {e}")
        return False

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Clonador de Voz Gratuito para Fala Comigo")
    parser.add_argument("--audio", required=True, help="Caminho para o áudio de amostra (MP3 ou WAV)")
    parser.add_argument("--text", required=True, help="Texto a ser falado na voz clonada")
    parser.add_argument("--output", default="output.wav", help="Caminho onde salvar o arquivo gerado")
    parser.add_argument("--ref-text", default="", help="Transcrição do áudio de referência (opcional)")
    
    args = parser.parse_args()
    clone_voice(args.audio, args.text, args.output, args.ref_text)
