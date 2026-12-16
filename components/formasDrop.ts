/**
 * Soltar a peça no buraco (Jogo das Formas).
 *
 * A posição do buraco é medida NA HORA em que o dedo solta a peça. Guardar a medida de antes não
 * serve: as formas do tabuleiro são sorteadas de novo a cada rodada e um buraco que se repete só
 * troca de lugar. No navegador o onLayout avisa quando o TAMANHO muda, não quando o elemento só
 * muda de lugar, e a peça certa era recusada por causa da posição antiga. A rolagem da tela e o
 * texto de feedback (que muda de altura) também deslocam o tabuleiro depois de medido.
 */

/** Retângulo na tela, nas mesmas coordenadas do pageX/pageY do toque. */
export type PageRect = { x: number; y: number; width: number; height: number };

/** O que `measure()` do React Native entrega: posição na tela em pageX/pageY (os dois últimos). */
type MeasureCallback = (
  x: number,
  y: number,
  width: number,
  height: number,
  pageX: number,
  pageY: number
) => void;

/** Qualquer elemento com `measure()` (um View, no app). */
export type Measurable = { measure?: (callback: MeasureCallback) => void } | null | undefined;

/**
 * Quanto além do centro do buraco ainda vale como "no lugar", em fração do tamanho dele.
 * Um pouco mais que a metade: o dedo pode estar na ponta da peça, e quem solta quase no buraco
 * não deve ouvir "tente de novo".
 */
export const HOLE_TOLERANCE = 0.55;

/** O ponto (dropX, dropY), em coordenadas da tela, cai dentro do buraco? */
export function isDropOnHole(dropX: number, dropY: number, hole: PageRect): boolean {
  const centerX = hole.x + hole.width / 2;
  const centerY = hole.y + hole.height / 2;
  return (
    Math.abs(dropX - centerX) < hole.width * HOLE_TOLERANCE &&
    Math.abs(dropY - centerY) < hole.height * HOLE_TOLERANCE
  );
}

/**
 * Mede onde o elemento está AGORA na tela. Devolve null quando não dá para medir: o elemento já
 * saiu da tela, não tem `measure()`, ou não respondeu a tempo (no navegador o aviso nunca vem
 * se o elemento foi removido).
 */
export function measureOnPage(node: Measurable, timeoutMs = 400): Promise<PageRect | null> {
  return new Promise((resolve) => {
    if (!node || typeof node.measure !== 'function') {
      resolve(null);
      return;
    }
    let answered = false;
    const timer = setTimeout(() => {
      if (answered) return;
      answered = true;
      resolve(null);
    }, timeoutMs);
    node.measure((_x, _y, width, height, pageX, pageY) => {
      if (answered) return;
      answered = true;
      clearTimeout(timer);
      resolve({ x: pageX, y: pageY, width, height });
    });
  });
}
