import asyncio
import edge_tts

ssml_morango = """
<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="pt-BR">
  <voice name="pt-BR-FranciscaNeural">
    <prosody rate="-20%">
      Mo<break time="320ms"/>ran<break time="320ms"/>go
    </prosody>
  </voice>
</speak>
"""

ssml_banana = """
<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="pt-BR">
  <voice name="pt-BR-FranciscaNeural">
    <prosody rate="-20%">
      Ba<break time="320ms"/>na<break time="320ms"/>na
    </prosody>
  </voice>
</speak>
"""

async def test():
    c1 = edge_tts.Communicate(ssml_morango, "pt-BR-FranciscaNeural")
    await c1.save("assets/sounds/madrinha/test_ssml_morango.mp3")
    print("Generated test_ssml_morango.mp3 with SSML!")

    c2 = edge_tts.Communicate(ssml_banana, "pt-BR-FranciscaNeural")
    await c2.save("assets/sounds/madrinha/test_ssml_banana.mp3")
    print("Generated test_ssml_banana.mp3 with SSML!")

if __name__ == "__main__":
    asyncio.run(test())
