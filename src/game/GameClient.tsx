import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { config } from './config';

const GameClient: React.FC = () => {
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && !gameRef.current) {
      gameRef.current = new Phaser.Game(config);
    }

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="w-screen h-screen bg-[#000] overflow-hidden relative">
      {/* Level Indicator - Floating Top Right */}
      <div className="absolute top-6 right-6 z-50 pointer-events-none">
        <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-lg border border-white/20 shadow-2xl font-mono">
          <div className="text-[10px] text-white/50 leading-none mb-1">CURRENT_STRETCH</div>
          <div className="text-xl font-bold text-orange-400 tracking-tighter">LVL_04</div>
        </div>
      </div>

      {/* Full Screen Game Canvas */}
      <div className="w-full h-full flex items-center justify-center">
        <div id="phaser-game"></div>
      </div>
    </div>
  );
};

export default GameClient;
