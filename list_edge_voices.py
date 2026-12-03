import asyncio
import edge_tts

async def list_voices():
    voices = await edge_tts.VoicesManager.create()
    pt_voices = voices.find(Language="pt", Gender="Female")
    print("Available PT Female Voices:")
    for v in pt_voices:
        print(f" - {v['ShortName']} ({v['FriendlyName']})")

asyncio.run(list_voices())
