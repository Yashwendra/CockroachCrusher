import React, { useEffect, useMemo, useState } from 'react';
import Game2D from './components/Game2D.jsx';
import PlayButton from './components/PlayButton.jsx';

const levels = Array.from({ length: 20 }, (_, index) => {
  const level = index + 1;
  return {
    id: level,
    name: `Level ${level}`,
    spawnRate: 1400 - level * 40,
    speed: 1 + level * 0.08,
    background: `radial-gradient(circle at top left, rgba(${24 + level * 5}, ${112 + level * 6}, 255, 0.22), transparent 32%), radial-gradient(circle at bottom right, rgba(${16 + level * 5}, 220, ${80 + level * 3}, 0.22), transparent 38%)`,
  };
});

const storageKey = 'cockroachCrusherProfile';
const leaderboardKey = 'cockroachCrusherLeaderboard';

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

export default function App() {
  const [playerName, setPlayerName] = useState('Crusher');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLevel, setActiveLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [kills, setKills] = useState(0);
  const [weapon, setWeapon] = useState('knife');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [allTimeBest, setAllTimeBest] = useState({ name: '---', score: 0 });
  const [leaderboard, setLeaderboard] = useState([]);
  const [levelComplete, setLevelComplete] = useState(false);

  useEffect(() => {
    const profile = loadStorage(storageKey, null);
    if (profile) setPlayerName(profile.name || 'Crusher');
    const board = loadStorage(leaderboardKey, []);
    setLeaderboard(board);
    if (board && board.length) {
      const best = board.reduce((b, e) => (e.score > b.score ? e : b), { name: '---', score: 0 });
      setAllTimeBest(best);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify({ name: playerName }));
  }, [playerName]);

  useEffect(() => {
    if (!leaderboard || leaderboard.length === 0) return;
    const best = leaderboard.reduce((b, e) => (e.score > b.score ? e : b), leaderboard[0]);
    setAllTimeBest(best);
  }, [leaderboard]);

  const currentLevel = useMemo(() => levels.find((it) => it.id === activeLevel), [activeLevel]);

  const handleStart = () => {
    setIsPlaying(true);
    setScore(0);
    setKills(0);
    setLevelComplete(false);
  };

  const handleScore = (pts) => setScore((s) => s + pts);
  const handleKill = () => setKills((k) => k + 1);

  useEffect(() => {
    function onFullChange() {
      setIsFullscreen(!!document.fullscreenElement);
      if (document.fullscreenElement) document.documentElement.style.overflow = 'hidden';
      else document.documentElement.style.overflow = '';
    }
    document.addEventListener('fullscreenchange', onFullChange);
    return () => document.removeEventListener('fullscreenchange', onFullChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (e) {
      // ignore
    }
  };

  const handleGameOver = (finalScore) => {
    if (activeLevel === 1) {
      setActiveLevel(2);
      setLevelComplete(false);
      return;
    }

    setLevelComplete(true);
    setIsPlaying(false);
    // persist to leaderboard (keep existing data)
    const entry = { name: playerName || 'Crusher', score: finalScore, when: Date.now() };
    const updated = [...leaderboard, entry].sort((a, b) => b.score - a.score).slice(0, 50);
    setLeaderboard(updated);
    localStorage.setItem(leaderboardKey, JSON.stringify(updated));
  };

  const handleLevelSelect = (id) => setActiveLevel(id);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.16),_transparent_28%),linear-gradient(180deg,_#020617,_#0f172a)] text-slate-200">
      <div className="container mx-auto px-6 py-8">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-sky-300">Police Patrol</h1>
            <div className="text-sm text-slate-300">Officer: <input value={playerName} onChange={(e) => setPlayerName(e.target.value)} className="ml-2 rounded bg-slate-800/60 px-2 py-1 text-sm text-white" /></div>
          </div>
          <div className="text-sm text-slate-400">Top Score: {allTimeBest.name} — {allTimeBest.score}</div>
        </header>

        {!isPlaying ? (
          <main>
            <section className="grid gap-6 xl:grid-cols-[1.6fr_0.9fr]">
              <div className="space-y-6 rounded-[38px] border border-white/10 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl">
                <div className="rounded-[28px] border border-sky-400/20 bg-slate-950/80 p-6 text-slate-100 shadow-xl">
                  <h2 className="text-3xl font-semibold text-white sm:text-4xl">Ready for police patrol?</h2>
                  <p className="mt-4 max-w-2xl text-slate-400">Enter your name and press Start Patrol to begin a 2-minute cartoon police chase. Drag the cop mascot anywhere on screen to catch rogue criminals in a playful cartoon mission.</p>
                </div>
                <div className="mt-8 flex justify-center">
                  <PlayButton onClick={handleStart} />
                </div>
              </div>

              <aside className="space-y-6">
                <div className="rounded-3xl border border-slate-800 bg-slate-950/90 p-6 text-slate-300 shadow-xl">
                  <h3 className="text-lg font-semibold text-white">How to play</h3>
                  <ul className="mt-4 space-y-3 text-slate-400">
                    <li>• Click or tap rogues to catch them.</li>
                    <li>• Use the Gun for area shots or Knife for close-range takedowns.</li>
                    <li>• Each level makes the chase faster and wilder.</li>
                  </ul>
                </div>
              </aside>
            </section>
          </main>
        ) : (
          <div className="fixed inset-0 z-40 bg-slate-900">
            <div className="absolute inset-0">
              <Game2D
                level={activeLevel}
                spawnRate={currentLevel.spawnRate}
                weapon={weapon}
                onScore={handleScore}
                onKill={handleKill}
                onGameOver={handleGameOver}
                isRunning={!levelComplete}
              />
            </div>
              <div className="absolute top-4 left-4 z-50 flex items-center gap-3">
              <button onClick={() => setIsPlaying(false)} className="rounded-md bg-slate-800/80 px-3 py-2 text-sm">Back</button>
              <div className="ml-2 text-white">Level {activeLevel}</div>
            </div>
            <div className="absolute top-4 right-4 z-50 flex items-center gap-4">
              <div className="text-2xl font-bold text-emerald-300">{score}</div>
            </div>
              <div className="absolute top-14 right-4 z-50 hidden sm:flex items-center gap-2">
              <button onClick={() => setWeapon('gun')} className={`rounded-md px-3 py-1 text-sm ${weapon === 'gun' ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-200'}`}>Gun</button>
              <button onClick={() => setWeapon('knife')} className={`rounded-md px-3 py-1 text-sm ${weapon === 'knife' ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-200'}`}>Knife</button>
              <button onClick={toggleFullscreen} className="rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-200">{isFullscreen ? 'Exit FS' : 'Fullscreen'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
