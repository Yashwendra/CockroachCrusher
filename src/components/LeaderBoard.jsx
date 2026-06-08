import React from 'react';

export default function LeaderBoard({ topScores }) {
  return (
    <div className="rounded-3xl border border-emerald-400/20 bg-slate-900/90 p-4 text-slate-100 shadow-xl shadow-slate-950/20">
      <div className="mb-3 text-sm uppercase tracking-[0.3em] text-emerald-300">Leaderboard</div>
      <div className="space-y-3">
        {topScores.length ? (
          topScores.map((entry, index) => (
            <div key={entry.id ?? index} className="flex items-center justify-between rounded-2xl bg-slate-800/80 px-4 py-3">
              <div className="space-y-0.5">
                <div className="font-semibold text-white">{entry.name}</div>
                <div className="text-xs text-slate-400">Level {entry.level} · {new Date(entry.date).toLocaleDateString()}</div>
              </div>
              <div className="text-emerald-300 font-semibold">{entry.score}</div>
            </div>
          ))
        ) : (
          <p className="text-slate-400">Play a level to generate leaderboard entries.</p>
        )}
      </div>
    </div>
  );
}
