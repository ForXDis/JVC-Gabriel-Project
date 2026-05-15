import Phaser from 'phaser';
import { createInitialGrid, GridCell, Operator, calculateOperation } from '../utils/mathLogic';

export default class BattleScene extends Phaser.Scene {
  private playerGrid: GridCell[] = [];
  private enemyGrid: GridCell[] = [];
  private playerSprites: Phaser.GameObjects.Container[] = [];
  private enemySprites: Phaser.GameObjects.Container[] = [];
  
  private playerBattleSprite!: Phaser.GameObjects.Sprite;
  private enemyBattleSprite!: Phaser.GameObjects.Sprite;
  
  private playerHP = 100;
  private enemyHP = 50;
  private maxCombine = 2;
  private currentCombines = 0;
  private isPlayerAttacker = true;
  private isProcessingTurn = false;
  private timer = 15;
  private timerEvent?: Phaser.Time.TimerEvent;
  
  private hpText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private playerValText!: Phaser.GameObjects.Text;
  private enemyValText!: Phaser.GameObjects.Text;
  private endTurnButton!: Phaser.GameObjects.Container;
  private undoButton!: Phaser.GameObjects.Container;
  private history: GridCell[][] = [];

  constructor() {
    super('BattleScene');
  }

  private currentBug: any;

  init(data: { bug: any, initiative: string }) {
    this.currentBug = data.bug;
    this.isPlayerAttacker = data.initiative === 'player';
    this.playerHP = 100;
    this.enemyHP = 50;
    this.isProcessingTurn = false;
    this.startNewTurn();
  }

  startNewTurn() {
    this.isProcessingTurn = false;
    if (this.endTurnButton) this.endTurnButton.setAlpha(1);
    if (this.undoButton) this.undoButton.setAlpha(1);
    this.currentCombines = 0;
    this.timer = 15;
    this.playerGrid = createInitialGrid();
    this.enemyGrid = createInitialGrid();
    this.history = [JSON.parse(JSON.stringify(this.playerGrid))];
    
    if (this.timerEvent) this.timerEvent.remove();
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: () => {
        this.timer--;
        if (this.timer <= 0) {
           this.statusText.setText('TIME_EXPIRED - VALUE_RESET');
           this.endTurn(true); 
        }
        this.updateTimerText();
      },
      loop: true
    });
  }

  create() {
    const { width, height } = this.scale;
    const centerX = width / 2;
    
    // Background parallax layers (beautiful cityscape)
    // Layer 1 is fixed (sky), layers 2-7 have parallax effect
    this.add.image(centerX, 0, 'map_bg_1').setOrigin(0.5, 0).setDisplaySize(width, height).setDepth(-100);
    
    for (let i = 2; i <= 7; i++) {
        const factor = 0.05 * (i - 1);
        const bg = this.add.tileSprite(centerX, height, width * 2, height, `map_bg_${i}`);
        bg.setOrigin(0.5, 1).setScrollFactor(factor).setDisplaySize(width, height).setDepth(-100 + i);
    }
    
    // Bottom grass area (using a tile if available)
    const groundHeight = 128; // Increased ground height
    const groundTop = height - groundHeight;
    const groundKey = this.textures.exists('tile_02') ? 'tile_02' : undefined;
    if (groundKey) {
        // Main solid ground
        this.add.tileSprite(centerX, height - groundHeight/2, width, groundHeight, groundKey).setDepth(-10);
    } else {
        this.add.rectangle(centerX, height - groundHeight/2, width, groundHeight, 0xdcfce7, 1).setDepth(-10);
    }

    // Battle Sprites
    // Positioning them exactly on the ground top (which is height - 64)
    this.playerBattleSprite = this.add.sprite(centerX - 90, groundTop, 'p_idle').setOrigin(0.5, 1).setScale(1.5).setDepth(20);
    this.enemyBattleSprite = this.add.sprite(centerX + 90, groundTop, 'e_idle').setOrigin(0.5, 1).setScale(1.5).setDepth(20).setFlipX(true);
    
    if (this.anims.exists('idle')) this.playerBattleSprite.play('idle');
    if (this.anims.exists('e_idle')) this.enemyBattleSprite.play('e_idle');

    // UI Panel at top
    const uiPanel = this.add.container(centerX, 55).setDepth(200);
    const uiBg = this.add.rectangle(0, 0, width - 40, 90, 0xffffff, 0.9).setStrokeStyle(2, 0x3b82f6);
    this.hpText = this.add.text(0, -25, `PLAYER: ${this.playerHP} | ENEMY: ${this.enemyHP}`, { font: 'bold 20px Monospace', color: '#1e293b' }).setOrigin(0.5);
    this.timerText = this.add.text(0, 0, `TIME_REMAINING: ${this.timer}s`, { font: 'bold 22px Monospace', color: '#ef4444' }).setOrigin(0.5);
    this.statusText = this.add.text(0, 25, this.isPlayerAttacker ? '>> PHASE: PLAYER_ATTACK' : '>> PHASE: PLAYER_DEFENSE', { font: 'bold 16px Monospace', color: '#3b82f6' }).setOrigin(0.5);
    uiPanel.add([uiBg, this.hpText, this.timerText, this.statusText]);

    // Position value labels above symmetric grid areas
    // Labels correctly aligned above the center of the grids
    this.playerValText = this.add.text(108, 130, 'PLAYER: 0', { font: 'bold 22px Monospace', color: '#16a34a' }).setOrigin(0.5).setDepth(150);
    this.enemyValText = this.add.text(692, 130, 'ENEMY: 0', { font: 'bold 22px Monospace', color: '#dc2626' }).setOrigin(0.5).setDepth(150);

    this.renderGrids();
    this.createUIButtons();
    
    this.time.delayedCall(2000, () => this.runAIProcess());
  }

  renderGrids() {
    const { width, height } = this.scale;
    const centerX = width / 2;
    const spacing = 58;
    const margin = 50; // Distance from screen edge

    this.playerSprites.forEach(s => s.destroy());
    this.enemySprites.forEach(s => s.destroy());
    
    // Perfectly symmetric layout: [GRID_P]  [SPRITE_P]  |  [SPRITE_E]  [GRID_E]
    // Player Grid starting at margin
    this.playerSprites = this.createGridSprites(margin, 160, this.playerGrid, true);
    
    // Enemy Grid starting so it ends at width - margin
    // 3 columns at spacing 58 => width = 2 * 58 + cell size(~50) = 116 + 50 = 166. 
    // Start at width - margin - (2 * spacing)
    const enemyStartX = width - margin - (2 * spacing);
    this.enemySprites = this.createGridSprites(enemyStartX, 160, this.enemyGrid, false);

    // Labels: centered on the 3x3 grids (column 1)
    if (this.playerValText) this.playerValText.setPosition(margin + spacing, 125);
    if (this.enemyValText) this.enemyValText.setPosition(enemyStartX + spacing, 125);

    // Characters positioned between the grids and the center
    // Symmetric distance from center
    const groundTop = height - 128; // Matches new ground height
    this.playerBattleSprite.setPosition(centerX - 90, groundTop);
    this.enemyBattleSprite.setPosition(centerX + 90, groundTop);

    this.updateValues();
  }

  createGridSprites(startX: number, startY: number, grid: GridCell[], isInteractive: boolean) {
    const spacing = 58; 
    const sprites: Phaser.GameObjects.Container[] = [];

    grid.forEach((cell, i) => {
      const x = startX + (i % 3) * spacing;
      const y = startY + Math.floor(i / 3) * spacing;
      const container = this.add.container(x, y).setDepth(100);
      
      let color = cell.isEmpty ? 0xeff6ff : 0xffffff;
      let strokeColor = 0xbfdbfe;
      let textColor = '#1e3a8a';

      if (!cell.isEmpty) {
        if (cell.type === 'number') {
          strokeColor = 0x22c55e;
          textColor = '#16a34a';
        } else if (cell.type === 'operator') {
          strokeColor = 0x3b82f6;
          textColor = '#2563eb';
        } else if (cell.type === 'pending') {
          color = 0x3b82f6;
          strokeColor = 0x2563eb;
          textColor = '#ffffff';
        }
      }
      
      const bg = this.add.rectangle(0, 0, 50, 50, color, 1).setStrokeStyle(2, strokeColor);
      const textSize = cell.type === 'pending' ? '12px' : '16px';
      const text = this.add.text(0, 0, cell.isEmpty ? '' : String(cell.value), { font: `bold ${textSize} Monospace`, color: textColor }).setOrigin(0.5);
      
      container.add([bg, text]);
      
      if (!cell.isEmpty && isInteractive) {
        container.setSize(50, 50);
        container.setInteractive({ draggable: true });
        container.on('drag', (p: any, dx: number, dy: number) => { 
          if (this.isProcessingTurn) return;
          container.x = p.x; 
          container.y = p.y; 
        });
        container.on('dragend', (pointer: any) => { this.handleDrop(i, pointer); });
      }
      sprites.push(container);
    });

    return sprites;
  }

  handleDrop(sourceIdx: number, pointer: Phaser.Input.Pointer) {
    if (this.isProcessingTurn) return;
    let targetIdx = -1;
    this.playerSprites.forEach((sprite, i) => {
      if (i === sourceIdx) return;
      const bounds = sprite.getBounds();
      if (pointer.x >= bounds.left && pointer.x <= bounds.right && pointer.y >= bounds.top && pointer.y <= bounds.bottom) {
        targetIdx = i;
      }
    });

    if (targetIdx !== -1) {
      this.processMergeLogic(this.playerGrid, sourceIdx, targetIdx);
    }
    this.renderGrids();
  }

  processMergeLogic(grid: GridCell[], idx1: number, idx2: number) {
    if (this.isProcessingTurn) return;
    const s = grid[idx1];
    const t = grid[idx2];
    
    if (grid === this.playerGrid) {
      this.history.push(JSON.parse(JSON.stringify(grid)));
    }

    if ((s.type === 'number' && t.type === 'operator') || (s.type === 'operator' && t.type === 'number')) {
      const numCell = s.type === 'number' ? s : t;
      const opCell = s.type === 'operator' ? s : t;
      const symbol = opCell.value === '*' ? 'x' : opCell.value;
      
      grid[idx2] = { 
        value: `${numCell.value}${symbol}`, 
        type: 'pending', 
        isEmpty: false, 
        isResult: numCell.isResult || false 
      };
      grid[idx1].isEmpty = true;
    } else if (s.type === 'pending' && t.type === 'number') {
      const pendingStr = s.value as string;
      const opChar = pendingStr[pendingStr.length - 1];
      const op = opChar === 'x' ? '*' : opChar;
      const val1 = parseInt(pendingStr.substring(0, pendingStr.length - 1));
      const val2 = t.value as number;
      grid[idx2] = { 
        value: calculateOperation(val1, op as Operator, val2), 
        type: 'number', 
        isEmpty: false,
        isResult: true
      };
      grid[idx1].isEmpty = true;
      if (grid === this.playerGrid) this.currentCombines++;
    } else if (s.type === 'number' && t.type === 'pending') {
      const pendingStr = t.value as string;
      const opChar = pendingStr[pendingStr.length - 1];
      const op = opChar === 'x' ? '*' : opChar;
      const val1 = parseInt(pendingStr.substring(0, pendingStr.length - 1));
      const val2 = s.value as number;
      grid[idx2] = { 
        value: calculateOperation(val1, op as Operator, val2), 
        type: 'number', 
        isEmpty: false,
        isResult: true
      };
      grid[idx1].isEmpty = true;
      if (grid === this.playerGrid) this.currentCombines++;
    }
    
    if (grid === this.playerGrid && this.currentCombines >= this.maxCombine) {
      this.endTurn();
    }
  }

  runAIProcess() {
    if (this.enemyHP <= 0 || this.playerHP <= 0 || this.timer <= 0 || this.isProcessingTurn) return;
    this.time.delayedCall(Phaser.Math.Between(2000, 4000), () => {
      this.aiPerformMove();
      if (this.timer > 2 && !this.isProcessingTurn) this.runAIProcess();
    });
  }

  aiPerformMove() {
     if (this.isProcessingTurn) return;
     const nums = this.enemyGrid.map((c, i) => ({c, i})).filter(x => !x.c.isEmpty && x.c.type === 'number');
     const ops = this.enemyGrid.map((c, i) => ({c, i})).filter(x => !x.c.isEmpty && x.c.type === 'operator');
     const pends = this.enemyGrid.map((c, i) => ({c, i})).filter(x => !x.c.isEmpty && x.c.type === 'pending');

     if (pends.length > 0 && nums.length > 0) {
       this.processMergeLogic(this.enemyGrid, pends[0].i, nums[0].i);
     } else if (nums.length > 0 && ops.length > 0) {
       this.processMergeLogic(this.enemyGrid, nums[0].i, ops[0].i);
     }
     this.renderGrids();
  }

  updateTimerText() { this.timerText.setText(`TIME_REMAINING: ${this.timer}s`); }

  updateValues() {
    const pVal = this.playerGrid.filter(c => !c.isEmpty && c.type === 'number' && c.isResult).reduce((acc, c) => acc + (c.value as number), 0);
    const eVal = this.enemyGrid.filter(c => !c.isEmpty && c.type === 'number' && c.isResult).reduce((acc, c) => acc + (c.value as number), 0);
    this.playerValText.setText(`PLAYER: ${pVal}`);
    this.enemyValText.setText(`ENEMY: ${eVal}`);
    return { pVal, eVal };
  }

  createUIButtons() {
    const { width, height } = this.scale;
    const centerX = width / 2;
    const buttonY = height - 60;
    
    this.endTurnButton = this.createButton(centerX + 90, buttonY, 'EXECUTE_TURN', 0x22c55e, () => this.endTurn());
    this.undoButton = this.createButton(centerX - 90, buttonY, 'RESTORE_MOVE', 0x3b82f6, () => this.undo());
    
    this.endTurnButton.setDepth(110);
    this.undoButton.setDepth(110);
  }

  createButton(x: number, y: number, label: string, color: number, callback: () => void) {
    const container = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, 160, 45, color).setInteractive();
    const text = this.add.text(0, 0, label, { font: 'bold 14px Monospace', color: '#ffffff' }).setOrigin(0.5);
    container.add([bg, text]);
    bg.on('pointerover', () => { if (!this.isProcessingTurn) bg.setAlpha(0.8); });
    bg.on('pointerout', () => { if (!this.isProcessingTurn) bg.setAlpha(1); });
    bg.on('pointerdown', () => {
      if (!this.isProcessingTurn) {
        bg.setAlpha(0.5);
        callback();
      }
    });
    return container;
  }

  undo() {
    if (this.isProcessingTurn) return;
    if (this.history.length > 1) {
      this.playerGrid = JSON.parse(JSON.stringify(this.history.pop()));
      this.currentCombines = Math.max(0, this.currentCombines - 1);
      this.renderGrids();
    }
  }
  
  endTurn(isTimeout = false) {
    if (this.isProcessingTurn) return;
    this.isProcessingTurn = true;
    this.endTurnButton.setAlpha(0.5);
    this.undoButton.setAlpha(0.5);

    if (this.timerEvent) this.timerEvent.remove();
    let { pVal, eVal } = this.updateValues();
    
    if (isTimeout) {
       pVal = 0; 
    }

    let damage = 0;
    if (this.isPlayerAttacker) {
      damage = Math.max(0, pVal - eVal);
      this.enemyHP -= damage;
      if (damage > 0 && this.anims.exists('attack')) {
          this.playerBattleSprite.play('attack');
          this.time.delayedCall(500, () => {
              if (this.anims.exists('e_hurt')) this.enemyBattleSprite.play('e_hurt');
          });
      }
    } else {
      damage = Math.max(0, eVal - pVal);
      this.playerHP -= damage;
      if (damage > 0 && this.anims.exists('e_attack')) {
          this.enemyBattleSprite.play('e_attack');
          this.time.delayedCall(500, () => {
              if (this.anims.exists('hurt')) this.playerBattleSprite.play('hurt');
          });
      }
    }

    this.updateHPDisplay();
    this.checkWinLoss();
    if (this.enemyHP > 0 && this.playerHP > 0) {
      this.isPlayerAttacker = !this.isPlayerAttacker;
      this.statusText.setText(this.isPlayerAttacker ? '>> PHASE: PLAYER_ATTACK' : '>> PHASE: PLAYER_DEFENSE');
      this.time.delayedCall(2000, () => {
        this.startNewTurn();
        this.renderGrids();
        this.runAIProcess();
      });
    }
  }

  updateHPDisplay() {
    this.hpText.setText(`PLAYER: ${this.playerHP} | ENEMY: ${this.enemyHP}`);
  }

  checkWinLoss() {
    if (this.enemyHP <= 0) {
      this.statusText.setText('SYSTEM_STABILIZED - BUG_SQUASHED');
      this.events.emit('victory', this.currentBug);
      this.time.delayedCall(2000, () => { this.scene.stop('BattleScene'); this.scene.resume('ExplorationScene'); });
    } else if (this.playerHP <= 0) {
      this.statusText.setText('CRITICAL_FAILURE - REBOOTING...');
      this.time.delayedCall(2000, () => { this.scene.start('ExplorationScene'); });
    }
  }

}
