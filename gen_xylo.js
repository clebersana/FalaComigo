const fs = require('fs');
const path = require('path');

const sampleRate = 44100;

// Frequencias temperadas
const notes = [
  { name: 'do', freq: 261.63 },
  { name: 're', freq: 293.66 },
  { name: 'mi', freq: 329.63 },
  { name: 'fa', freq: 349.23 },
  { name: 'sol', freq: 392.00 },
  { name: 'la', freq: 440.00 },
  { name: 'si', freq: 493.88 },
  { name: 'do2', freq: 523.25 },
  // Oitava de cima, para as músicas de verdade (ex.: Parabéns pra Você vai do Sol ao Sol agudo)
  { name: 're2', freq: 587.33 },
  { name: 'mi2', freq: 659.25 },
  { name: 'fa2', freq: 698.46 },
  { name: 'sol2', freq: 783.99 }
];

function writeWav(filename, samples) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = samples.length * (bitsPerSample / 8);
  const fileSize = 36 + dataSize;

  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF Chunk
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(fileSize, 4);
  buffer.write('WAVE', 8);

  // fmt Sub-chunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // subchunk size
  buffer.writeUInt16LE(1, 20); // audio format (1 = PCM)
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);

  // data Sub-chunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Escrever samples
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    const intSample = s < 0 ? s * 32768 : s * 32767;
    buffer.writeInt16LE(intSample, 44 + i * 2);
  }

  fs.writeFileSync(filename, buffer);
}

// Xilofone Envelope
function generateNote(freq, durationSec = 1.0) {
  const numSamples = Math.floor(sampleRate * durationSec);
  const samples = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    // Fundamental pura
    let osc = Math.sin(2 * Math.PI * freq * t);
    // Harmônico para dar a ressonancia metálica da madeira/tecla
    osc += 0.3 * Math.sin(2 * Math.PI * (freq * 2.76) * t); // Xylophone has a strong overtone

    // Envelope Percussivo
    // Ataque imediato (10ms) e decay exponencial rapido (~500ms)
    let env = 0;
    if (t < 0.01) {
      env = t / 0.01;
    } else {
      env = Math.exp(-9 * (t - 0.01)); 
    }

    samples[i] = osc * env * 0.8; // Ganho 0.8 pra nao clipar
  }

  return samples;
}

const outDir = path.join(__dirname, 'assets', 'sounds');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

notes.forEach(n => {
  const samples = generateNote(n.freq, 1.2);
  const outPath = path.join(outDir, `${n.name}.wav`);
  writeWav(outPath, samples);
  console.log('Generate:', outPath);
});
