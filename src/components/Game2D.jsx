import React, { useEffect, useRef, useState } from 'react';

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

export default function Game2D({ level = 1, spawnRate = 1000, weapon = 'knife', onScore, onKill, onGameOver, isRunning }) {
  const [bugs, setBugs] = useState([]);
  const [particles, setParticles] = useState([]);
  const [playerPos, setPlayerPos] = useState({ x: 0, y: 0 });
  const [isMoving, setIsMoving] = useState(false);
  const ids = useRef(0);
  const raf = useRef(null);
  const lastSpawn = useRef(Date.now());
  const lastUpdate = useRef(Date.now());
  const startTime = useRef(Date.now());
  const duration = 120; // 120 seconds rounds
  const pointerDown = useRef(false);

  useEffect(() => {
    setBugs([]);
    setParticles([]);
    ids.current = 0;
    lastSpawn.current = Date.now();
    startTime.current = Date.now();
    setPlayerPos({ x: window.innerWidth / 2, y: window.innerHeight - 120 });
  }, [level]);

  useEffect(() => {
    function update() {
      const now = Date.now();
      const dt = Math.min(0.05, (now - lastUpdate.current) / 1000); // cap dt to avoid big jumps
      lastUpdate.current = now;
      setBugs((prev) => {
        const moved = prev.map((b) => {
          const speedFactor = 0.55; // dampen movement for smoother, smaller motion
          let nx = b.x + b.vx * dt * 60 * speedFactor;
          let ny = b.y + b.vy * dt * 60 * speedFactor;
          if (nx < 2) { nx = 2; b.vx *= -1; }
          if (nx > window.innerWidth - 42) { nx = window.innerWidth - 42; b.vx *= -1; }
          if (ny < 60) { ny = 60; b.vy *= -1; }
          if (ny > window.innerHeight - 120) { ny = window.innerHeight - 120; b.vy *= -1; }
          return { ...b, x: nx, y: ny, rot: (b.rot + b.vr * dt * 60) % 360 };
        });
        return moved;
      });

      // spawn
      if (isRunning && now - lastSpawn.current > Math.max(350, spawnRate)) {
        lastSpawn.current = now;
        ids.current += 1;
        setBugs((cur) => [
          ...cur,
          {
            id: ids.current,
            x: rand(40, window.innerWidth - 80),
            y: rand(120, window.innerHeight - 160),
            // smaller, smoother initial velocities (pixels/frame baseline)
            vx: rand(-1 - level * 0.08, 1 + level * 0.08),
            vy: rand(-0.8 - level * 0.06, 0.8 + level * 0.06),
            rot: rand(0, 360),
            vr: rand(-4, 4),
          },
        ]);
      }

      // particles expire
      setParticles((cur) => cur.filter((p) => now - p.t < 600));

      // remove bugs that were marked 'hit' after short delay to show hit flash
      setBugs((cur) => cur.filter((b) => !(b.hit && now - b.hit > 220)));

      // check round end
      if ((now - startTime.current) / 1000 >= duration) {
        onGameOver();
        return; // stop spawning further
      }

      raf.current = requestAnimationFrame(update);
    }

    raf.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf.current);
  }, [spawnRate, level, isRunning, onGameOver]);

  const handleHit = (bugId, e) => {
    e.stopPropagation();
    const b = bugs.find((x) => x.id === bugId);
    if (!b) return;
    setParticles((cur) => [...cur, { id: Date.now(), x: b.x + 16, y: b.y + 16, t: Date.now() }]);
    setBugs((cur) => cur.filter((x) => x.id !== bugId));
    const base = 10 + level * 2;
    const points = weapon === 'gun' ? Math.floor(base * 2.2) : base;
    onScore(points);
    if (onKill) onKill();
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(800, ctx.currentTime);
      g.gain.setValueAtTime(0.05, ctx.currentTime);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.06);
    } catch (err) {
      // ignore audio errors
    }
  };

  const hitAt = (x, y) => {
    if (!isRunning) return;

    setPlayerPos({ x, y });
    setIsMoving(true);
    clearTimeout(hitAt._t);
    hitAt._t = setTimeout(() => setIsMoving(false), 240);

    if (weapon === 'gun') {
      setParticles((cur) => [...cur, { id: Date.now(), x, y, t: Date.now(), type: 'muzzle' }]);
      const radius = 70 + level * 2;
      // mark bugs as hit so we can show a cartoon hit-flash before removing
      setBugs((cur) => cur.map((b) => {
        const dx = b.x + 16 - x;
        const dy = b.y + 16 - y;
        if (!b.hit && dx * dx + dy * dy <= radius * radius) {
          const points = Math.floor((10 + level * 2) * 2.2);
          onScore(points);
          if (onKill) onKill();
          return { ...b, hit: Date.now() };
        }
        return b;
      }));
    } else {
      setParticles((cur) => [...cur, { id: Date.now(), x, y, t: Date.now(), type: 'knife' }]);
      const radius = 48;
      // knife: mark hit so we can show a cartoon hit-flash before removing
      setBugs((cur) => cur.map((b) => {
        const dx = b.x + 16 - x;
        const dy = b.y + 16 - y;
        if (!b.hit && dx * dx + dy * dy <= radius * radius) {
          const points = 10 + level * 2;
          onScore(points);
          if (onKill) onKill();
          return { ...b, hit: Date.now() };
        }
        return b;
      }));
    }

    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = weapon === 'gun' ? 'square' : 'sawtooth';
      o.frequency.setValueAtTime(weapon === 'gun' ? 900 : 1200, ctx.currentTime);
      g.gain.setValueAtTime(0.03, ctx.currentTime);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.05);
    } catch (err) {}
  };

  const handlePointerDown = (e) => {
    pointerDown.current = true;
    hitAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (!pointerDown.current) return;
    hitAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    pointerDown.current = false;
  };

  return (
    <div
      className="game2d-root relative h-full w-full overflow-hidden bg-gradient-to-br from-sky-900 to-slate-900"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {bugs.map((b) => {
        const dx = b.x + 16 - playerPos.x;
        const dy = b.y + 16 - playerPos.y;
        const near = dx * dx + dy * dy <= (120 * 120);
        const classes = `bug-2d absolute flex items-center justify-center select-none ${b.hit ? 'bug-hit' : ''}`;
        return (
        <div
          key={b.id}
          onPointerDown={(e) => {
            e.stopPropagation();
            hitAt(e.clientX, e.clientY);
          }}
          className={classes}
          style={{ left: b.x, top: b.y, transform: `rotate(${b.rot}deg)` }}
        >
          <div className={`bug-body ${near ? 'near' : ''} ${b.hit ? 'hit' : ''}`} />
          <div className="bug-leg leg-a" />
          <div className="bug-leg leg-b" />
          <div className="bug-eye left" />
          <div className="bug-eye right" />
        </div>
      )})}

      {particles.map((p) => {
        if (p.type === 'muzzle') {
          return <div key={p.id} className="muzzle absolute" style={{ left: p.x, top: p.y }} />;
        }
        if (p.type === 'knife') {
          return <div key={p.id} className="knife-swing absolute" style={{ left: p.x, top: p.y }} />;
        }
        return <div key={p.id} className="blood absolute" style={{ left: p.x - 6, top: p.y - 6 }} />;
      })}

      <div className="player-avatar" style={{ left: playerPos.x, top: playerPos.y }}>
        <div className={`player-body ${isMoving ? 'moving' : ''}`}>
          <div className="player-face">
            <div className="player-eye left" />
            <div className="player-eye right" />
            <div className="player-mouth" />
          </div>
          <div className="player-hat">
            <div className="player-hat-top" />
            <div className="player-badge" />
          </div>
        </div>
      </div>
    </div>
  );
}
