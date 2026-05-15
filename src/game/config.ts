import Phaser from 'phaser';
import ExplorationScene from './scenes/ExplorationScene';
import BattleScene from './scenes/BattleScene';

export const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: '100%',
  height: '100%',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 800 },
      debug: false,
    },
  },
  scene: [ExplorationScene, BattleScene],
  parent: 'phaser-game',
  audio: {
    noAudio: true
  }
};
