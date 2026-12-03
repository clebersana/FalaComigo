"""
Gerador em Lote de Vozes Neurais Humanas em Português para Fala Comigo v0.1.1
Usa Microsoft Neural Studio Voice (pt-BR-FranciscaNeural - voz humana afetuosa)

Como usar:
Execute: python generate_all_voices.py
Os arquivos serão gerados automaticamente em assets/sounds/madrinha/
"""

import os
import sys
import asyncio
import edge_tts

# Vozes PT-BR disponíveis:
# 'pt-BR-FranciscaNeural' (Feminina, calorosa, perfeita para educação infantil)
# 'pt-BR-ThalitaNeural' (Feminina, jovem e expressiva)
# 'pt-BR-AntonioNeural' (Masculina)
VOICE_NAME = "pt-BR-FranciscaNeural"

VOICE_PHRASES = [
    # Elogios Positivos
    {"file": "elogio_otimo.mp3", "text": "Ótimo!"},
    {"file": "elogio_perfeito.mp3", "text": "Perfeito!"},
    {"file": "elogio_incrivel.mp3", "text": "Incrível!"},
    {"file": "elogio_parabens.mp3", "text": "Parabéns!"},
    {"file": "elogio_muito_bem.mp3", "text": "Muito bem!"},
    {"file": "elogio_arrasou.mp3", "text": "Arrasou!"},
    {"file": "elogio_sensacional.mp3", "text": "Sensacional!"},

    # Jogo das Roupas
    {"file": "roupas_instrucao.mp3", "text": "Vista o boneco!"},
    {"file": "roupas_arrastar.mp3", "text": "Arraste até o corpo."},
    {"file": "roupas_venceu.mp3", "text": "Lindo! Você vestiu o boneco! Ganhou cinco estrelas!"},
    {"file": "roupas_tente_novamente.mp3", "text": "Vamos tentar de novo."},

    # Jogo das Formas
    {"file": "formas_instrucao.mp3", "text": "Mova a forma até o lugar certo."},
    {"file": "formas_tente_novamente.mp3", "text": "Quase! Vamos tentar de novo?"},
    {"file": "formas_venceu.mp3", "text": "Viva! Você completou o desafio das formas! Ganhou cinco estrelas!"},

    # Jogo das Bolhas
    {"file": "bolhas_instrucao.mp3", "text": "Estoure as bolhas!"},
    {"file": "bolhas_instrucao_ordem.mp3", "text": "Estoure os números na ordem certa. Comece pelo um!"},
    {"file": "bolhas_venceu.mp3", "text": "Viva! Você estourou todas as bolhas! Ganhou estrelas!"},

    # Bolhas Musicais
    {"file": "bolhas_musicais_instrucao.mp3", "text": "Estoure as bolhas musicais!"},
    {"file": "bolhas_musicais_instrucao_ordem.mp3", "text": "Toque nas notas na ordem certa. Comece pelo Dó!"},
    {"file": "bolhas_musicais_venceu.mp3", "text": "Música linda! Você ganhou estrelas!"},

    # Janela do Tempo
    {"file": "sala_nivel1.mp3", "text": "Vamos fazer o dia! Toque no relógio do Sol."},
    {"file": "sala_nivel2.mp3", "text": "Lá fora é Noite. Toque na Noite para combinar."},
    {"file": "sala_nivel3.mp3", "text": "Está chovendo. Onde está a chuva?"},
    {"file": "sala_nivel4.mp3", "text": "Está sol lá fora! O que nós vamos usar no calor?"},
    {"file": "sala_nivel5.mp3", "text": "Muita chuva! O que vamos usar para nos proteger?"},
    {"file": "sala_fim.mp3", "text": "Parabéns! Você entende muito de natureza!"},
    {"file": "sala_tente_novamente.mp3", "text": "Tente de novo."},

    # Frutas
    {"file": "frutas_venceu.mp3", "text": "Viva! Você conseguiu completar todos os desafios! Ganhou cinco estrelas!"},

    # Números 1 a 9
    {"file": "numero_1.mp3", "text": "Um"},
    {"file": "numero_2.mp3", "text": "Dois"},
    {"file": "numero_3.mp3", "text": "Três"},
    {"file": "numero_4.mp3", "text": "Quatro"},
    {"file": "numero_5.mp3", "text": "Cinco"},
    {"file": "numero_6.mp3", "text": "Seis"},
    {"file": "numero_7.mp3", "text": "Sete"},
    {"file": "numero_8.mp3", "text": "Oito"},
    {"file": "numero_9.mp3", "text": "Nove"},

    # Notas Musicais
    {"file": "nota_do.mp3", "text": "Dó"},
    {"file": "nota_re.mp3", "text": "Ré"},
    {"file": "nota_mi.mp3", "text": "Mi"},
    {"file": "nota_fa.mp3", "text": "Fá"},
    {"file": "nota_sol.mp3", "text": "Sol"},
    {"file": "nota_la.mp3", "text": "Lá"},
    {"file": "nota_si.mp3", "text": "Si"}
]

async def generate_all():
    output_dir = "assets/sounds/madrinha"
    os.makedirs(output_dir, exist_ok=True)
    
    print(f"✨ Gerando {len(VOICE_PHRASES)} falas neurais na voz '{VOICE_NAME}' em '{output_dir}/'...\n")
    
    for idx, item in enumerate(VOICE_PHRASES, 1):
        out_path = os.path.join(output_dir, item["file"])
        print(f"[{idx}/{len(VOICE_PHRASES)}] Gerando '{item['file']}' -> Text: \"{item['text']}\"")
        
        communicate = edge_tts.Communicate(item["text"], VOICE_NAME, rate="-5%")
        await communicate.save(out_path)
    
    print(f"\n🎉 Sucesso! Todas as {len(VOICE_PHRASES)} falas foram geradas em '{output_dir}/'!")

if __name__ == "__main__":
    asyncio.run(generate_all())
