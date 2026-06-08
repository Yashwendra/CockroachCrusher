import React from 'react';

export default function PlayButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="play-button-round group relative h-24 w-24 rounded-full bg-red-600 shadow-2xl transition-all duration-300 hover:bg-red-700 active:scale-95"
      aria-label="Play"
    >
      {/* Zoom animation wrapper */}
      <div className="play-button-zoom-animation absolute inset-0 flex items-center justify-center">
        {/* Play icon */}
        <svg
          className="h-10 w-10 fill-white transition-all duration-300"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M8 5v14l11-7z" />
        </svg>
      </div>

      {/* Outer glow effect */}
      <div className="play-button-glow absolute -inset-2 rounded-full border-2 border-red-400/0 group-hover:border-red-400/50 transition-all duration-300 opacity-0 group-hover:opacity-100" />
    </button>
  );
}
