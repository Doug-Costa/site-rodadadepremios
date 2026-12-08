// Locução do sorteio no navegador (mesmas vozes da TV, em public/audio/<idioma>/).
//
// - Uma fala por vez, numa fila única: a voz do prêmio entra depois da bola que fechou a linha.
// - Bola "mais recente vence": se chegarem várias de uma vez, só a última é falada.
// - Navegadores só liberam áudio depois de um toque do usuário: chame `unlockVoice()`
//   dentro do clique que liga o som.

import { theme } from "./theme";

const DIR = theme.language === "es" ? "es" : "pt-br";
const WINNER_MUSIC = `/audio/${DIR}/${DIR === "es" ? "winner_es.mp3" : "winner_br.mp3"}`;
const MAX_SOUND_MS = 6000; // proteção caso 'ended' nunca dispare

// Trilha de ganhador: player separado da voz, por baixo dela. Abaixa (ducking)
// enquanto a narração fala e volta depois; nunca sobe acima da voz.
const MUSIC_VOLUME = 0.55;
const MUSIC_DUCKED = 0.18;
const MUSIC_FADE_OUT_MS = 1200;
// Linhas 1 e 2: trilha curta (cobre a voz do prêmio, ~3,5s) para não atravessar as próximas bolas.
// Cartela cheia / jackpot: trilha inteira (~15s), o sorteio acabou.
const LINE_MUSIC_MS = 4500;
const LINE_MUSIC_FADE_MS = 800;
let music: HTMLAudioElement | null = null;
let musicFade: ReturnType<typeof setInterval> | undefined;
let musicCut: ReturnType<typeof setTimeout> | undefined;
/** Trilha atual é a curta (linha 1/2): sai assim que a próxima bola for narrada. */
let musicShort = false;
let musicStartedAt = 0;

function rampMusic(to: number, ms = 250, then?: () => void) {
  const audio = music;
  if (!audio) return;
  clearInterval(musicFade);
  const from = audio.volume;
  const steps = Math.max(1, Math.round(ms / 40));
  let i = 0;
  musicFade = setInterval(() => {
    i++;
    audio.volume = Math.min(1, Math.max(0, from + (to - from) * (i / steps)));
    if (i >= steps) {
      clearInterval(musicFade);
      musicFade = undefined;
      then?.();
    }
  }, 40);
}

function musicActive() {
  return !!music && !music.paused && !music.ended;
}

function duckMusic(talking: boolean) {
  if (musicActive()) rampMusic(talking ? MUSIC_DUCKED : MUSIC_VOLUME);
}

/**
 * Toca a trilha de ganhador. `line` 1 ou 2 = versão curta; 3 ou sem valor (jackpot) = trilha inteira.
 * Se já estiver tocando, continua — e uma curta vira inteira se sair cartela cheia/jackpot.
 */
export function playWinnerMusic(line?: number) {
  const short = line === 1 || line === 2;
  if (musicActive()) {
    if (!short && musicShort) {
      clearTimeout(musicCut);
      musicShort = false;
      duckMusic(playing || queue.length > 0); // desfaz um fade-out curto que já tenha começado
    }
    return;
  }
  const audio = (music ??= new Audio());
  clearInterval(musicFade);
  clearTimeout(musicCut);
  musicShort = short;
  musicStartedAt = Date.now();
  audio.src = WINNER_MUSIC;
  audio.currentTime = 0;
  // Com narração tocando ou na fila, já entra baixa (sem estouro no começo).
  audio.volume = playing || queue.length ? MUSIC_DUCKED : MUSIC_VOLUME;
  audio.play().catch(() => {});
  if (short) musicCut = setTimeout(() => stopWinnerMusic(LINE_MUSIC_FADE_MS), LINE_MUSIC_MS);
}

function stopWinnerMusic(fadeMs = MUSIC_FADE_OUT_MS) {
  clearTimeout(musicCut);
  if (!musicActive()) return;
  rampMusic(0, fadeMs, () => music?.pause());
}

type Clip = { kind: "ball" | "prize"; src: string; at?: number };

let queue: Clip[] = [];
let playing = false;
let unlocking = false;
let player: HTMLAudioElement | null = null;
let finishCurrent: (() => void) | null = null;

function getPlayer() {
  return (player ??= new Audio());
}

function playNext() {
  if (playing || unlocking) return;
  const clip = queue.shift();
  if (!clip) return;
  playing = true;
  const audio = getPlayer();
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(guard);
    audio.removeEventListener("ended", finish);
    audio.removeEventListener("error", finish);
    finishCurrent = null;
    playing = false;
    if (!queue.length) duckMusic(false);
    playNext();
  };
  // Próxima bola (sorteada depois do prêmio) começou a ser narrada: a trilha curta de linha sai na hora.
  // A bola que fechou a linha pode ainda estar na fila — essa não corta.
  if (clip.kind === "ball" && musicShort && (clip.at ?? 0) > musicStartedAt) stopWinnerMusic(LINE_MUSIC_FADE_MS);
  else duckMusic(true);
  const guard = setTimeout(finish, MAX_SOUND_MS);
  finishCurrent = finish;
  audio.addEventListener("ended", finish);
  audio.addEventListener("error", finish);
  audio.src = clip.src;
  audio.play().catch(finish);
}

function enqueue(clip: Clip) {
  if (clip.kind === "ball") queue = queue.filter(item => item.kind !== "ball");
  queue.push(clip);
  playNext();
}

/** Libera o áudio no navegador (precisa rodar dentro de um toque/clique). */
export function unlockVoice() {
  const audio = getPlayer();
  unlocking = true;
  audio.muted = true;
  audio.src = `/audio/${DIR}/1.mp3`;
  const done = () => {
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;
    unlocking = false;
    playNext();
  };
  audio.play().then(done, done);
  // A trilha usa outro player: libera ele também no mesmo toque.
  const m = (music ??= new Audio());
  m.muted = true;
  m.src = WINNER_MUSIC;
  const mDone = () => { m.pause(); m.currentTime = 0; m.muted = false; };
  m.play().then(mDone, mDone);
}

export function speakBall(number: number) {
  if (number >= 1 && number <= 90) enqueue({ kind: "ball", src: `/audio/${DIR}/${number}.mp3`, at: Date.now() });
}

export function speakPrize(line: number) {
  const file = line === 3 ? "win_bingo.mp3" : line === 2 ? "win_line2.mp3" : line === 1 ? "win_line1.mp3" : "";
  if (!file) return;
  enqueue({ kind: "prize", src: `/audio/${DIR}/${file}` });
  playWinnerMusic(line);
}

/**
 * Para a narração. `keepMusic` (fim do sorteio): descarta só as bolas pendentes e deixa a fala
 * do prêmio ("¡Bingo! Tenemos un gran ganador") terminar, junto com a trilha de ganhador.
 */
export function stopVoice(opts?: { keepMusic?: boolean }) {
  if (opts?.keepMusic) {
    // não interrompe o que está tocando (a bola que fechou a cartela dura ~1s; depois vem o prêmio)
    queue = queue.filter(clip => clip.kind === "prize");
    return;
  }
  queue = [];
  player?.pause();
  finishCurrent?.();
  if (!opts?.keepMusic) stopWinnerMusic();
}
