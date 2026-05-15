import Phaser from 'phaser';

export default class ExplorationScene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private bugs!: Phaser.Physics.Arcade.Group;

  constructor() {
    super('ExplorationScene');
  }

  preload() {
    // Assets from provided sprite sheets
    this.load.spritesheet('p_idle', 'assets/player/Idle.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('p_walk', 'assets/player/Walk.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('p_run', 'assets/player/Run.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('p_jump', 'assets/player/Jump.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('p_dead', 'assets/player/Dead.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('p_hurt', 'assets/player/Hurt.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('p_attack1', 'assets/player/Attack_1.png', { frameWidth: 128, frameHeight: 128 });

    // Enemy Assets
    this.load.spritesheet('e_idle', 'assets/enemy/Idle.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_hurt', 'assets/enemy/Hurt.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_dead', 'assets/enemy/Dead.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_attack1', 'assets/enemy/Attack_1.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_attack2', 'assets/enemy/Attack_2.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_charge1', 'assets/enemy/Charge_1.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_charge2', 'assets/enemy/Charge_2.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_shot1', 'assets/enemy/Shot_1.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_shot2', 'assets/enemy/Shot_2.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_enable', 'assets/enemy/Enabling.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_shutdown', 'assets/enemy/Shutdown.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('e_walk', 'assets/enemy/Walk.png', { frameWidth: 128, frameHeight: 128 });

    // Fallback: Generate simple textures if actual assets aren't loaded
    const graphics = this.make.graphics({ x: 0, y: 0 });
    
    // Player fallback
    graphics.fillStyle(0xf59e0b, 1);
    graphics.fillRect(0, 0, 32, 48);
    graphics.generateTexture('player_fallback', 32, 48);
    
    // Bug
    graphics.clear();
    graphics.fillStyle(0x8b5cf6, 1);
    graphics.fillCircle(16, 16, 14);
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(8, 10, 6, 4);
    graphics.fillRect(18, 10, 6, 4);
    graphics.generateTexture('bug', 32, 32);

    // Platform
    graphics.clear();
    graphics.fillStyle(0x78350f, 1);
    graphics.fillRect(0, 10, 200, 110);
    graphics.fillStyle(0x22c55e, 1);
    graphics.fillRect(0, 0, 200, 15);
    graphics.generateTexture('platform', 200, 120);

    // BACKGROUND ASSETS
    for (let i = 1; i <= 7; i++) {
        this.load.image(`map_bg_${i}`, `assets/map/background/${i}.png`);
    }

    // Tiles
    for (let i = 1; i <= 10; i++) {
        const tileNum = i.toString().padStart(2, '0');
        this.load.image(`tile_${tileNum}`, `assets/map/tiles/Tile_${tileNum}.png`);
    }

    // Decorations
    for (let i = 1; i <= 5; i++) {
        this.load.image(`deco_${i}`, `assets/map/object/decoration/${i}.png`);
    }

    // Fallback: Generate simple textures if actual assets aren't loaded (only for basics)
    graphics.clear();

    // House
    graphics.clear();
    graphics.fillStyle(0x92400e, 1); // Base
    graphics.fillRect(10, 30, 80, 70);
    graphics.fillStyle(0x7f1d1d, 1); // Roof
    graphics.beginPath();
    graphics.moveTo(50, 0);
    graphics.lineTo(0, 35);
    graphics.lineTo(100, 35);
    graphics.closePath();
    graphics.fillPath();
    graphics.fillStyle(0xfef08a, 1); // Window
    graphics.fillRect(25, 45, 20, 20);
    graphics.fillRect(55, 45, 20, 20);
    graphics.fillStyle(0x451a03, 1); // Door
    graphics.fillRect(35, 75, 30, 25);
    graphics.generateTexture('house', 100, 100);

    // Bush
    graphics.clear();
    graphics.fillStyle(0x15803d, 1);
    graphics.fillCircle(15, 15, 15);
    graphics.fillCircle(35, 15, 20);
    graphics.fillCircle(55, 15, 15);
    graphics.generateTexture('bush', 70, 35);

    // Cloud
    graphics.clear();
    graphics.fillStyle(0xffffff, 0.8);
    graphics.fillCircle(20, 20, 15);
    graphics.fillCircle(40, 20, 20);
    graphics.fillCircle(60, 20, 15);
    graphics.generateTexture('cloud', 80, 40);
  }

  create() {
    const worldWidth = 2000;
    const { width, height } = this.scale;
    
    this.cameras.main.setBackgroundColor('#87ceeb'); // Sky blue

    // Parallax background layers (using the new 7-layer city assets)
    // Layer 1 is the farthest (sky/clouds), Layer 7 is the closest buildings
    this.add.tileSprite(0, 0, width, height, 'map_bg_1').setOrigin(0, 0).setScrollFactor(0).setDepth(-100);
    for (let i = 2; i <= 7; i++) {
        const factor = 0.05 * (i - 1);
        // We create a wider tileSprite so it scrolls further without repeating weirdly
        const bg = this.add.tileSprite(0, height, worldWidth * 2, 600, `map_bg_${i}`);
        bg.setOrigin(0, 1).setScrollFactor(factor).setDepth(-100 + i).setScale(height / 600);
    }
    
    // Scattered Clouds
    for (let i = 0; i < 6; i++) {
        const x = Phaser.Math.Between(0, worldWidth);
        const y = Phaser.Math.Between(50, 200);
        this.add.image(x, y, 'cloud').setScrollFactor(0.4).setAlpha(0.6).setScale(0.8 + Math.random()).setDepth(-1.5);
    }

    // Scattered Decorations
    for (let i = 0; i < 6; i++) {
        const x = Phaser.Math.Between(100, worldWidth - 100);
        const decoKey = `deco_${Phaser.Math.Between(1, 5)}`;
        this.add.image(x, height - 64, decoKey).setOrigin(0.5, 1).setScale(0.8 + Math.random() * 0.4).setDepth(6);
    }

    // Set world bounds
    this.physics.world.setBounds(0, 0, worldWidth, height);
    this.cameras.main.setBounds(0, 0, worldWidth, height);

    // Animations
    const createSafeAnim = (key: string, texture: string, endFrame: number, rate: number, repeat: number = -1) => {
      if (this.textures.exists(texture) && !this.anims.exists(key)) {
        try {
          this.anims.create({
            key,
            frames: this.anims.generateFrameNumbers(texture, { start: 0, end: endFrame }),
            frameRate: rate,
            repeat
          });
        } catch (e) {
          console.warn(`Failed to create animation: ${key}`, e);
        }
      }
    };

    createSafeAnim('idle', 'p_idle', 5, 10);
    createSafeAnim('walk', 'p_walk', 6, 12); // indices 0-6 = 7 frames
    createSafeAnim('run', 'p_run', 7, 15);
    createSafeAnim('jump', 'p_jump', 7, 10, 0);
    createSafeAnim('fall', 'p_jump', 7, 10); 
    createSafeAnim('dead', 'p_dead', 3, 10, 0);
    createSafeAnim('hurt', 'p_hurt', 1, 10, 0); // index 0-1 = 2 frames
    createSafeAnim('attack', 'p_attack1', 4, 15, 0); 
    
    // Enemy Animations
    createSafeAnim('e_idle', 'e_idle', 4, 10);
    createSafeAnim('e_hurt', 'e_hurt', 1, 10, 0);
    createSafeAnim('e_dead', 'e_dead', 4, 10, 0);
    createSafeAnim('e_attack', 'e_attack1', 3, 10, 0); // index 0-3 = 4 frames
    createSafeAnim('e_charge', 'e_charge1', 1, 10); // Attempt 2 frames
    createSafeAnim('e_walk', 'e_walk', 7, 10);

    // Ground
    const groundHeight = 64;
    const groundTop = height - groundHeight;
    // Use tile_02 as the grass top
    const groundKey = this.textures.exists('tile_02') ? 'tile_02' : 'platform';
    const ground = this.add.tileSprite(worldWidth/2, height - groundHeight/2, worldWidth, groundHeight, groundKey);
    this.physics.add.existing(ground, true);
    ground.setDepth(10);
    
    // Spawn player near the start
    const playerKey = this.textures.exists('p_idle') ? 'p_idle' : 'player_fallback';
    this.player = this.physics.add.sprite(200, groundTop - 100, playerKey);
    this.player.setBounce(0.1);
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(20);
    
    // Camera settings
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setLerp(0.1, 0.1); // Smooth following
    
    // Adjust body size for the 128x128 sprite to match the character body
    const setNormalHitbox = () => {
      if (this.textures.exists('p_idle')) {
        // Refined hitbox to match sprite body
        this.player.body.setSize(36, 80);
        this.player.body.setOffset(46, 48); 
      } else {
        this.player.body.setSize(32, 48);
      }
    };

    setNormalHitbox();

    // Dynamic Attack Hitbox
    this.player.on('animationupdate', (anim: any, frame: any) => {
      if (anim.key === 'attack') {
        if (frame.index >= 3 && frame.index <= 5) { // The big swing frames
          const width = 80;
          const hitHeight = 80;
          const yOffset = 48;
          if (this.player.flipX) {
            this.player.body.setSize(width, hitHeight);
            this.player.body.setOffset(15, yOffset); // Reach left
          } else {
            this.player.body.setSize(width, hitHeight);
            this.player.body.setOffset(46, yOffset); // Reach right
          }
        } else {
          setNormalHitbox();
        }
      }
    });

    this.player.on('animationcomplete-attack', () => {
      this.isAttacking = false;
      setNormalHitbox();
    });

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as any;

    this.bugs = this.physics.add.group();
    this.spawnBugs();

    this.physics.add.collider(this.player, ground);
    this.physics.add.collider(this.bugs, ground);
    this.physics.add.overlap(this.player, this.bugs, this.handleEncounter, undefined, this);
  }

  private inEncounter = false;
  private isAttacking = false;

  spawnBugs() {
    this.inEncounter = false;
    this.isAttacking = false;
    const worldWidth = 2000;
    const { height } = this.scale;
    const groundHeight = 60;
    const groundTop = height - groundHeight;
    
    // Clear existing bugs
    this.bugs.clear(true, true);

    for (let i = 0; i < 5; i++) {
        const x = Phaser.Math.Between(800, worldWidth - 500);
        const y = groundTop - 300; 
        const enemyKey = this.textures.exists('e_idle') ? 'e_idle' : 'bug';
        const bug = this.bugs.create(x, y, enemyKey);
        bug.setBounce(0.1);
        bug.setCollideWorldBounds(true);
        bug.setVelocityX(Phaser.Math.Between(-100, 100));
        bug.setDepth(20); 
        bug.setScale(0.8); // Scale down enemy slightly as requested

        if (this.textures.exists('e_idle')) {
            bug.play('e_idle');
            // Matching player's more reasonably sized hitbox
            bug.body.setSize(36, 80);
            bug.body.setOffset(46, 48); 
        }
    }
  }

  private safePlay(animKey: string) {
    if (this.anims.exists(animKey)) {
      this.player.play(animKey, true);
    }
  }

  update() {
    if (this.inEncounter) return;

    if (this.player.y > this.scale.height + 100) {
      this.scene.start('ExplorationScene');
      return;
    }

    const leftInput = this.cursors.left.isDown || this.wasd.A.isDown;
    const rightInput = this.cursors.right.isDown || this.wasd.D.isDown;
    const upInput = this.cursors.up.isDown || this.wasd.W.isDown;
    const attackInput = Phaser.Input.Keyboard.JustDown(this.cursors.space);

    const isGrounded = this.player.body.touching.down;

    // Handle Attack
    if (attackInput && !this.isAttacking) {
      this.isAttacking = true;
      this.player.setVelocityX(0); // Stop movement while attacking
      this.safePlay('attack');
    }

    if (this.isAttacking) return;

    if (leftInput) {
      this.player.setVelocityX(-200);
      this.player.setFlipX(true);
      if (isGrounded) this.safePlay('run');
    } else if (rightInput) {
      this.player.setVelocityX(200);
      this.player.setFlipX(false);
      if (isGrounded) this.safePlay('run');
    } else {
      this.player.setVelocityX(0);
      if (isGrounded) this.safePlay('idle');
    }

    if (!isGrounded) {
      if (this.player.body.velocity.y < 0) {
        this.safePlay('jump');
      } else {
        this.safePlay('fall');
      }
    }

    if (upInput && isGrounded) {
      this.player.setVelocityY(-400);
    }

    // Update bugs direction and animation only if they are near the camera
    const cam = this.cameras.main.worldView;
    const padding = 200;
    
    this.bugs.getChildren().forEach((bug: any) => {
        // Culling: Only process AI if bug is near the viewport
        if (bug.x < cam.left - padding || bug.x > cam.right + padding) {
            bug.setVelocityX(0); // Optional: pause movement if off-screen
            return;
        }

        // Simple AI: Wander or Chase
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, bug.x, bug.y);
        if (dist < 400 && !this.inEncounter) {
            // Chase
            if (this.player.x < bug.x) {
                bug.setVelocityX(-120);
            } else {
                bug.setVelocityX(120);
            }
        } else if (!this.inEncounter) {
            // Patrol wander: occasionally change direction
            if (Phaser.Math.Between(0, 100) < 2) {
                bug.setVelocityX(Phaser.Math.Between(-100, 100));
            }
        }

        if (bug.body.velocity.x > 0) {
            bug.setFlipX(false);
            if (this.anims.exists('e_walk')) bug.play('e_walk', true);
        } else if (bug.body.velocity.x < 0) {
            bug.setFlipX(true);
            if (this.anims.exists('e_walk')) bug.play('e_walk', true);
        } else {
            if (this.anims.exists('e_idle')) bug.play('e_idle', true);
        }
    });
  }

  handleEncounter(player: any, bug: any) {
    if (this.inEncounter) return;
    this.inEncounter = true;

    let initiative: 'player' | 'enemy' = 'enemy';

    if (this.isAttacking) {
      initiative = 'player';
    } else {
      // Calculate based on positioning if not attacking
      const playerX = player.x;
      const bugX = bug.x;
      const playerVelX = player.body.velocity.x;
      initiative = (playerVelX > 0 && playerX < bugX) || (playerVelX < 0 && playerX > bugX) ? 'player' : 'enemy';
    }
    
    this.scene.pause();
    this.scene.launch('BattleScene', { bug, initiative });

    const battleScene = this.scene.get('BattleScene');
    
    battleScene.events.once('victory', (defeatedBug: any) => {
      if (defeatedBug) {
        defeatedBug.destroy();
        this.time.delayedCall(500, () => this.checkVictory());
      }
    });

    battleScene.events.once('shutdown', () => {
        this.inEncounter = false;
    });
  }

  checkVictory() {
    if (this.bugs.countActive() === 0) {
      this.inEncounter = true; // Block movement
      
      const { width, height } = this.scale;
      const camX = this.cameras.main.worldView.centerX;
      const camY = this.cameras.main.worldView.centerY;

      const overlay = this.add.container(camX, camY).setDepth(1000);
      const bg = this.add.rectangle(0, 0, 480, 240, 0xffffff, 1).setStrokeStyle(4, 0x22c55e);
      const title = this.add.text(0, -60, '✨ VICTORY ✨', { font: 'bold 42px Monospace', color: '#16a34a' }).setOrigin(0.5);
      const sub = this.add.text(0, -10, 'The Math World is safe again!', { font: '18px Monospace', color: '#334155' }).setOrigin(0.5);
      
      const btnBg = this.add.rectangle(0, 60, 240, 50, 0x22c55e).setInteractive();
      const btnText = this.add.text(0, 60, 'PLAY AGAIN', { font: 'bold 20px Monospace', color: '#fff' }).setOrigin(0.5);
      
      btnBg.on('pointerdown', () => {
        this.scene.restart();
      });

      overlay.add([bg, title, sub, btnBg, btnText]);
    }
  }
}
