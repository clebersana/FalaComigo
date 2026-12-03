import asyncio
import edge_tts

async def test():
    # Teste sem XML tags para evitar que a voz leia "speak version..."
    c1 = edge_tts.Communicate("Mo, ran, go.", "pt-BR-FranciscaNeural", rate="-25%")
    await c1.save("assets/sounds/madrinha/silaba_morango.mp3")
    print("Regenerated silaba_morango.mp3 cleanly!")

    c2 = edge_tts.Communicate("Ba, na, na.", "pt-BR-FranciscaNeural", rate="-25%")
    await c2.save("assets/sounds/madrinha/silaba_banana.mp3")
    print("Regenerated silaba_banana.mp3 cleanly!")

if __name__ == "__main__":
    asyncio.run(test())
