import React from 'react';
import { render } from '@testing-library/react-native';
import { Boquinha } from '../components/Boquinha';
import { MouthPose } from '../components/mouthPoses';

const POSES: MouthPose[] = ['a', 'e', 'i', 'o', 'u', 'fechada', 'lingua', 'dente_labio', 'sorriso', 'bico'];

async function jsonOf(pose: MouthPose): Promise<string> {
  const { toJSON } = await render(<Boquinha pose={pose} size={120} />);
  return JSON.stringify(toJSON());
}

describe('Boquinha', () => {
  it.each(POSES)('desenha a pose %s sem erro e com conteúdo', async (pose) => {
    const json = await jsonOf(pose);
    expect(json.length).toBeGreaterThan(2000);
    expect(json).not.toMatch(/NaN|undefined/);
  });

  it('cada desenho tem os seus próprios nomes de degradê (vários ficam na tela juntos)', async () => {
    const a = await jsonOf('a');
    const b = await jsonOf('a');
    const idsA = new Set(a.match(/"name":"(bq\d+)up"/g));
    const idsB = new Set(b.match(/"name":"(bq\d+)up"/g));
    expect(idsA.size).toBe(1);
    expect(idsB.size).toBe(1);
    expect([...idsA][0]).not.toBe([...idsB][0]);
  });

  it('todo degradê ou recorte usado no desenho está definido nele', async () => {
    for (const pose of POSES) {
      const json = await jsonOf(pose);
      const used = new Set<string>([
        ...[...json.matchAll(/"brushRef":"([^"]+)"/g)].map((m) => m[1]),
        ...[...json.matchAll(/"clipPath":"([^"]+)"/g)].map((m) => m[1]),
      ]);
      expect(used.size).toBeGreaterThan(0);
      for (const id of used) {
        expect(json).toContain(`"name":"${id}"`);
      }
    }
  });
});
