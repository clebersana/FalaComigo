"""
Gerador de Áudios de Fonoestimulação Silábica Limpa para Fala Comigo v0.1.1
Usa pontuação por vírgulas ("Mo, ran, go.") com taxa desacelerada (-25%)
para criar pausas fonéticas naturais sem tags XML.

Como usar:
python generate_syllables.py
"""

import os
import asyncio
import edge_tts

VOICE_NAME = "pt-BR-FranciscaNeural"

# Mapeamento completo dos itens divididos por fonemas com pontuação por vírgula
SYLLABLE_CLEAN_ITEMS = [
    # Frutas
    {"key": "silaba_morango.mp3", "parts": ["Mo", "ran", "go"]},
    {"key": "silaba_banana.mp3", "parts": ["Ba", "na", "na"]},
    {"key": "silaba_uva.mp3", "parts": ["U", "va"]},
    {"key": "silaba_maca.mp3", "parts": ["Ma", "çã"]},
    {"key": "silaba_pera.mp3", "parts": ["Pe", "ra"]},
    {"key": "silaba_laranja.mp3", "parts": ["La", "ran", "ja"]},
    {"key": "silaba_limao.mp3", "parts": ["Li", "mão"]},
    {"key": "silaba_abacaxi.mp3", "parts": ["A", "ba", "ca", "xi"]},

    # Vegetais
    {"key": "silaba_cenoura.mp3", "parts": ["Ce", "nou", "ra"]},
    {"key": "silaba_tomate.mp3", "parts": ["To", "ma", "te"]},
    {"key": "silaba_alface.mp3", "parts": ["Al", "fa", "ce"]},
    {"key": "silaba_pepino.mp3", "parts": ["Pe", "pi", "no"]},
    {"key": "silaba_berinjela.mp3", "parts": ["Be", "rin", "je", "la"]},
    {"key": "silaba_abobora.mp3", "parts": ["A", "bó", "bo", "ra"]},
    {"key": "silaba_cebola.mp3", "parts": ["Ce", "bo", "la"]},
    {"key": "silaba_brocolis.mp3", "parts": ["Bró", "co", "lis"]},

    # Formas
    {"key": "silaba_circulo.mp3", "parts": ["Cír", "cu", "lo"]},
    {"key": "silaba_triangulo.mp3", "parts": ["Tri", "ân", "gu", "lo"]},
    {"key": "silaba_quadrado.mp3", "parts": ["Qua", "dra", "do"]},
    {"key": "silaba_retangulo.mp3", "parts": ["Re", "tân", "gu", "lo"]},
    {"key": "silaba_coracao.mp3", "parts": ["Co", "ra", "ção"]},
    {"key": "silaba_estrela.mp3", "parts": ["Es", "tre", "la"]},
    {"key": "silaba_nuvem.mp3", "parts": ["Nu", "vem"]},
    {"key": "silaba_oval.mp3", "parts": ["O", "val"]},
    {"key": "silaba_rosto.mp3", "parts": ["Ros", "to"]},
    {"key": "silaba_hexagono.mp3", "parts": ["He", "xá", "go", "no"]},
    {"key": "silaba_losango.mp3", "parts": ["Lo", "san", "go"]},
    {"key": "silaba_cruz.mp3", "parts": ["Cruz"]},
    {"key": "silaba_lua.mp3", "parts": ["Lu", "a"]},
    {"key": "silaba_gota.mp3", "parts": ["Go", "ta"]},
    {"key": "silaba_flor.mp3", "parts": ["Flor"]},
    {"key": "silaba_seta.mp3", "parts": ["Se", "ta"]},

    # Roupas
    {"key": "silaba_chapeu.mp3", "parts": ["Cha", "péu"]},
    {"key": "silaba_camisa.mp3", "parts": ["Ca", "mi", "sa"]},
    {"key": "silaba_colete.mp3", "parts": ["Co", "le", "te"]},
    {"key": "silaba_casaco.mp3", "parts": ["Ca", "sa", "co"]},
    {"key": "silaba_calca.mp3", "parts": ["Cal", "ça"]},
    {"key": "silaba_luvas.mp3", "parts": ["Lu", "vas"]},
    {"key": "silaba_meias.mp3", "parts": ["Mei", "as"]},
    {"key": "silaba_sapatos.mp3", "parts": ["Sa", "pa", "tos"]},

    # Clima
    {"key": "silaba_sol.mp3", "parts": ["Sol"]},
    {"key": "silaba_nuvem-chuva.mp3", "parts": ["Nu", "vem"]},
    {"key": "silaba_guarda-chuva.mp3", "parts": ["Guar", "da", "chu", "va"]},
    {"key": "silaba_oculos.mp3", "parts": ["Ó", "cu", "los"]},
    {"key": "silaba_pijama.mp3", "parts": ["Pi", "ja", "ma"]}
]

async def generate():
    output_dir = "assets/sounds/madrinha"
    os.makedirs(output_dir, exist_ok=True)
    
    print(f"✨ Gerando {len(SYLLABLE_CLEAN_ITEMS)} áudios de fonoestimulação com pontuação limpa...\n")
    
    for idx, item in enumerate(SYLLABLE_CLEAN_ITEMS, 1):
        out_path = os.path.join(output_dir, item["key"])
        clean_text = ", ".join(item["parts"]) + "."
        print(f"[{idx}/{len(SYLLABLE_CLEAN_ITEMS)}] Gerando '{item['key']}' -> Text: \"{clean_text}\"")
        
        communicate = edge_tts.Communicate(clean_text, VOICE_NAME, rate="-25%")
        await communicate.save(out_path)
    
    print(f"\n🎉 Sucesso! Todos os {len(SYLLABLE_CLEAN_ITEMS)} áudios limpos foram gerados em '{output_dir}/'!")

if __name__ == "__main__":
    asyncio.run(generate())
