import Phaser from "phaser";
import { COMBO_WINDOW_MS, GAME_HEIGHT, GAME_WIDTH, ROUND_SECONDS } from "../constants.js";
import { ensureAudioUnlocked, playTone } from "../systems/audio.js";
import { loadHighScore, saveHighScore } from "../systems/storage.js";
import { createButton } from "../ui/button.js";

export default class MainScene extends Phaser.Scene {
  constructor() {
    super("main-scene");
    this.score = 0;
    this.timeLeft = ROUND_SECONDS;
    this.gameOver = false;
    this.roundActive = false;
    this.isPaused = false;
    this.highScore = 0;
    this.comboCount = 0;
    this.bestCombo = 1;
    this.lastCollectTime = -Infinity;
    this.currentMoveDuration = 1200;
    this.currentTargetScale = 1;
    this.joystickPointerId = null;
  }

  create() {
    this.createBackground();
    this.createTextures();
    this.createPlayer();
    this.createTargets();
    this.createUi();
    this.createStartOverlay();
    this.createEndOverlay();
    this.createPauseOverlay();
    this.createTouchControls();
    this.bindInputShortcuts();
    this.enterStartState();
  }

  createBackground() {
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x0a1020, 0x0a1020, 0x15264a, 0x15264a, 1);
    graphics.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    for (let i = 0; i < 60; i += 1) {
      graphics.fillStyle(0x2b4f9f, Phaser.Math.FloatBetween(0.1, 0.45));
      graphics.fillCircle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.Between(1, 3),
      );
    }
  }

  createTextures() {
    const maker = this.make.graphics({ x: 0, y: 0, add: false });

    maker.clear();
    maker.fillStyle(0x57e5ff, 1);
    maker.fillCircle(18, 18, 18);
    maker.fillStyle(0xffffff, 0.35);
    maker.fillCircle(12, 12, 7);
    maker.generateTexture("player", 36, 36);

    maker.clear();
    maker.fillStyle(0xffc145, 1);
    maker.fillPoints(
      [
        new Phaser.Geom.Point(16, 0),
        new Phaser.Geom.Point(22, 11),
        new Phaser.Geom.Point(34, 13),
        new Phaser.Geom.Point(25, 22),
        new Phaser.Geom.Point(28, 34),
        new Phaser.Geom.Point(16, 27),
        new Phaser.Geom.Point(4, 34),
        new Phaser.Geom.Point(7, 22),
        new Phaser.Geom.Point(0, 13),
        new Phaser.Geom.Point(10, 11),
      ],
      true,
    );
    maker.generateTexture("target", 34, 34);

    maker.clear();
    maker.fillStyle(0xff5a70, 1);
    maker.fillCircle(17, 17, 14);
    maker.lineStyle(3, 0xffd2d9, 1);
    maker.strokeCircle(17, 17, 12);
    maker.fillStyle(0x38121a, 0.45);
    maker.fillTriangle(17, 4, 29, 30, 5, 30);
    maker.generateTexture("risk-target", 34, 34);

    maker.destroy();
  }

  createPlayer() {
    this.player = this.physics.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, "player");
    this.player.setCollideWorldBounds(true);
    this.player.setDamping(true);
    this.player.setDrag(0.92);
    this.player.setMaxVelocity(430);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys("W,A,S,D");
  }

  createTargets() {
    this.target = this.physics.add.image(0, 0, "target");
    this.target.body.setAllowGravity(false);
    this.physics.add.overlap(this.player, this.target, this.collectTarget, null, this);
    this.tweens.add({
      targets: this.target,
      angle: 360,
      duration: 2400,
      repeat: -1,
    });

    this.riskTarget = this.physics.add.image(0, 0, "risk-target");
    this.riskTarget.body.setAllowGravity(false);
    this.physics.add.overlap(this.player, this.riskTarget, this.collectRiskTarget, null, this);
    this.tweens.add({
      targets: this.riskTarget,
      angle: -360,
      duration: 1800,
      repeat: -1,
    });
  }

  createUi() {
    this.highScore = loadHighScore();

    this.scoreText = this.add.text(24, 20, "Score: 0", {
      fontFamily: "Georgia, serif",
      fontSize: "32px",
      color: "#ffe7a8",
    });

    this.highScoreText = this.add.text(GAME_WIDTH / 2, 24, `Best: ${this.highScore}`, {
      fontFamily: "Georgia, serif",
      fontSize: "24px",
      color: "#9fd9ff",
    });
    this.highScoreText.setOrigin(0.5, 0);

    this.timeText = this.add.text(GAME_WIDTH - 24, 20, `Time: ${ROUND_SECONDS}`, {
      fontFamily: "Georgia, serif",
      fontSize: "32px",
      color: "#b0d8ff",
    });
    this.timeText.setOrigin(1, 0);

    this.comboText = this.add.text(GAME_WIDTH / 2, 60, "", {
      fontFamily: "Verdana, sans-serif",
      fontSize: "24px",
      color: "#ffe9a6",
    });
    this.comboText.setOrigin(0.5, 0);
    this.comboText.setAlpha(0);

    this.feedbackText = this.add.text(GAME_WIDTH / 2, 95, "", {
      fontFamily: "Verdana, sans-serif",
      fontSize: "20px",
      color: "#ffb5c0",
    });
    this.feedbackText.setOrigin(0.5, 0);
    this.feedbackText.setAlpha(0);

    this.pauseText = this.add.text(GAME_WIDTH - 24, 64, "Pause", {
      fontFamily: "Verdana, sans-serif",
      fontSize: "22px",
      color: "#dce9ff",
      backgroundColor: "#1c3d78",
      padding: { left: 10, right: 10, top: 6, bottom: 6 },
    });
    this.pauseText.setOrigin(1, 0);
    this.pauseText.setInteractive({ useHandCursor: true });
    this.pauseText.on("pointerup", () => this.togglePause());

    this.tipText = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT - 22,
      "Move: Arrow/WASD or left joystick. Gold +combo, Red Orb +5 but -3s",
      {
        fontFamily: "Verdana, sans-serif",
        fontSize: "16px",
        color: "#ffffff",
      },
    );
    this.tipText.setOrigin(0.5, 1);
    this.tipText.setAlpha(0.9);
  }

  createStartOverlay() {
    this.startOverlay = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    const panel = this.add.rectangle(0, 0, 620, 340, 0x050910, 0.82);
    panel.setStrokeStyle(2, 0x4f90ff, 0.85);
    const title = this.add.text(0, -108, "Phaser Collector", {
      fontFamily: "Georgia, serif",
      fontSize: "56px",
      color: "#ffffff",
    });
    title.setOrigin(0.5);
    const subtitle = this.add.text(0, -34, "Gold Star: combo points | Red Orb: +5 score and -3 seconds", {
      fontFamily: "Verdana, sans-serif",
      fontSize: "20px",
      color: "#b8ccff",
    });
    subtitle.setOrigin(0.5);
    const mobileHint = this.add.text(0, 4, "Mobile: drag left-side joystick to move", {
      fontFamily: "Verdana, sans-serif",
      fontSize: "18px",
      color: "#9ac6ff",
    });
    mobileHint.setOrigin(0.5);

    const startButton = createButton(this, {
      x: 0,
      y: 92,
      width: 220,
      height: 56,
      label: "Start Game",
      onClick: () => this.startRound(),
    });

    this.startOverlay.add([panel, title, subtitle, mobileHint, ...startButton]);
  }

  createEndOverlay() {
    this.endOverlay = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.endOverlay.setVisible(false);

    const panel = this.add.rectangle(0, 0, 620, 360, 0x050910, 0.82);
    panel.setStrokeStyle(2, 0x4f90ff, 0.85);
    const title = this.add.text(0, -116, "Time Up!", {
      fontFamily: "Georgia, serif",
      fontSize: "56px",
      color: "#ffffff",
    });
    title.setOrigin(0.5);

    this.finalScoreText = this.add.text(0, -46, "Final Score: 0", {
      fontFamily: "Georgia, serif",
      fontSize: "34px",
      color: "#ffe7a8",
    });
    this.finalScoreText.setOrigin(0.5);

    this.finalBestText = this.add.text(0, -2, "Best: 0", {
      fontFamily: "Verdana, sans-serif",
      fontSize: "22px",
      color: "#9fd9ff",
    });
    this.finalBestText.setOrigin(0.5);

    this.finalComboText = this.add.text(0, 30, "Best Combo: x1", {
      fontFamily: "Verdana, sans-serif",
      fontSize: "20px",
      color: "#ffd37f",
    });
    this.finalComboText.setOrigin(0.5);

    const playAgainButton = createButton(this, {
      x: 0,
      y: 88,
      width: 220,
      height: 56,
      label: "Play Again",
      onClick: () => this.startRound(),
    });
    const menuButton = createButton(this, {
      x: 0,
      y: 154,
      width: 220,
      height: 56,
      label: "Main Menu",
      onClick: () => this.returnToMenu(),
    });

    this.endOverlay.add([
      panel,
      title,
      this.finalScoreText,
      this.finalBestText,
      this.finalComboText,
      ...playAgainButton,
      ...menuButton,
    ]);
  }

  createPauseOverlay() {
    this.pauseOverlay = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.pauseOverlay.setVisible(false);

    const panel = this.add.rectangle(0, 0, 460, 300, 0x061022, 0.88);
    panel.setStrokeStyle(2, 0x86b0ff, 0.9);
    const title = this.add.text(0, -94, "Paused", {
      fontFamily: "Georgia, serif",
      fontSize: "52px",
      color: "#ffffff",
    });
    title.setOrigin(0.5);

    const resumeButton = createButton(this, {
      x: 0,
      y: -20,
      width: 210,
      height: 52,
      label: "Resume",
      onClick: () => this.togglePause(false),
    });
    const restartButton = createButton(this, {
      x: 0,
      y: 48,
      width: 210,
      height: 52,
      label: "Restart",
      onClick: () => this.startRound(),
    });
    const menuButton = createButton(this, {
      x: 0,
      y: 114,
      width: 210,
      height: 52,
      label: "Main Menu",
      onClick: () => this.returnToMenu(),
    });

    this.pauseOverlay.add([panel, title, ...resumeButton, ...restartButton, ...menuButton]);
  }

  createTouchControls() {
    this.joystickBasePos = new Phaser.Math.Vector2(120, GAME_HEIGHT - 110);
    this.joystickVector = new Phaser.Math.Vector2(0, 0);
    this.joystickRadius = 48;
    this.joystickKnobRadius = 24;

    this.joystickBase = this.add.circle(this.joystickBasePos.x, this.joystickBasePos.y, this.joystickRadius, 0x2f73ff, 0.28);
    this.joystickKnob = this.add.circle(this.joystickBasePos.x, this.joystickBasePos.y, this.joystickKnobRadius, 0x9bc3ff, 0.68);
    this.joystickBase.setStrokeStyle(2, 0xd9e8ff, 0.6);
    this.joystickKnob.setStrokeStyle(2, 0xffffff, 0.7);
    this.joystickBase.setVisible(false);
    this.joystickKnob.setVisible(false);

    this.input.on("pointerdown", (pointer) => {
      if (!this.roundActive || this.gameOver || this.isPaused) {
        return;
      }
      if (pointer.x > GAME_WIDTH * 0.45 || pointer.y < GAME_HEIGHT * 0.4 || this.joystickPointerId !== null) {
        return;
      }
      this.joystickPointerId = pointer.id;
      this.joystickBasePos.set(pointer.x, pointer.y);
      this.joystickBase.setPosition(pointer.x, pointer.y).setVisible(true);
      this.joystickKnob.setPosition(pointer.x, pointer.y).setVisible(true);
      this.updateJoystickFromPointer(pointer);
    });

    this.input.on("pointermove", (pointer) => {
      if (pointer.id === this.joystickPointerId) {
        this.updateJoystickFromPointer(pointer);
      }
    });

    const releaseJoystick = (pointer) => {
      if (pointer.id !== this.joystickPointerId) {
        return;
      }
      this.joystickPointerId = null;
      this.joystickVector.set(0, 0);
      this.joystickBase.setVisible(false);
      this.joystickKnob.setVisible(false);
    };

    this.input.on("pointerup", releaseJoystick);
    this.input.on("pointerupoutside", releaseJoystick);
  }

  updateJoystickFromPointer(pointer) {
    const dx = pointer.x - this.joystickBasePos.x;
    const dy = pointer.y - this.joystickBasePos.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const clamped = Math.min(distance, this.joystickRadius);
    const angle = Math.atan2(dy, dx);
    const knobX = this.joystickBasePos.x + Math.cos(angle) * clamped;
    const knobY = this.joystickBasePos.y + Math.sin(angle) * clamped;

    this.joystickKnob.setPosition(knobX, knobY);
    if (distance <= 0.0001) {
      this.joystickVector.set(0, 0);
      return;
    }
    this.joystickVector.set((Math.cos(angle) * clamped) / this.joystickRadius, (Math.sin(angle) * clamped) / this.joystickRadius);
  }

  bindInputShortcuts() {
    this.pauseKey = this.input.keyboard.addKeys("P,ESC");
  }

  enterStartState() {
    this.resetCoreState();
    this.player.setPosition(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.player.setVelocity(0, 0);
    this.player.setAcceleration(0, 0);
    this.player.body.moves = false;
    this.target.disableBody(true, true);
    this.riskTarget.disableBody(true, true);
    this.scoreText.setText("Score: 0");
    this.timeText.setText(`Time: ${ROUND_SECONDS}`);
    this.timeText.setColor("#b0d8ff");
    this.comboText.setAlpha(0);
    this.feedbackText.setAlpha(0);
    this.tipText.setVisible(true);
    this.pauseText.setVisible(false);
    this.startOverlay.setVisible(true);
    this.endOverlay.setVisible(false);
    this.pauseOverlay.setVisible(false);
    this.hideJoystick();
  }

  returnToMenu() {
    this.stopRoundTimer();
    this.stopTargetMotion();
    this.enterStartState();
  }

  startRound() {
    ensureAudioUnlocked(this);
    this.resetCoreState();
    this.roundActive = true;

    this.scoreText.setText("Score: 0");
    this.timeText.setText(`Time: ${ROUND_SECONDS}`);
    this.timeText.setColor("#b0d8ff");
    this.comboText.setAlpha(0);
    this.feedbackText.setAlpha(0);
    this.tipText.setVisible(true);
    this.pauseText.setVisible(true);
    this.startOverlay.setVisible(false);
    this.endOverlay.setVisible(false);
    this.pauseOverlay.setVisible(false);

    this.player.setPosition(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.player.setVelocity(0, 0);
    this.player.setAcceleration(0, 0);
    this.player.body.moves = true;

    this.target.enableBody(true, 0, 0, true, true);
    this.riskTarget.enableBody(true, 0, 0, true, true);
    this.applyDifficulty();
    this.repositionCollectible(this.target, "targetMoveTween", true);
    this.repositionCollectible(this.riskTarget, "riskMoveTween", true, 80);

    this.restartTimer();
    playTone(this, 520, 0.05, "sine", 0.03);
  }

  resetCoreState() {
    this.score = 0;
    this.timeLeft = ROUND_SECONDS;
    this.gameOver = false;
    this.roundActive = false;
    this.isPaused = false;
    this.comboCount = 0;
    this.bestCombo = 1;
    this.lastCollectTime = -Infinity;
    this.joystickVector.set(0, 0);
  }

  restartTimer() {
    this.stopRoundTimer();
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.isPaused || !this.roundActive) {
          return;
        }
        this.timeLeft -= 1;
        this.timeText.setText(`Time: ${this.timeLeft}`);
        this.handleTimeWarning();
        this.applyDifficulty();
        if (this.timeLeft <= 0) {
          this.endGame();
        }
      },
    });
  }

  stopRoundTimer() {
    if (this.timerEvent) {
      this.timerEvent.remove(false);
      this.timerEvent = null;
    }
  }

  handleTimeWarning() {
    if (this.timeLeft <= 5 && this.timeLeft > 0) {
      this.timeText.setColor("#ff8e8e");
      playTone(this, 210 + this.timeLeft * 30, 0.08, "square", 0.028);
      this.tweens.add({
        targets: this.timeText,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 100,
        yoyo: true,
      });
      return;
    }

    this.timeText.setColor("#b0d8ff");
  }

  collectTarget() {
    if (!this.roundActive || this.gameOver || this.isPaused) {
      return;
    }

    const now = this.time.now;
    if (now - this.lastCollectTime <= COMBO_WINDOW_MS) {
      this.comboCount += 1;
    } else {
      this.comboCount = 1;
    }
    this.lastCollectTime = now;
    this.bestCombo = Math.max(this.bestCombo, this.comboCount);

    const comboBonus = Math.floor((this.comboCount - 1) / 2);
    const points = 1 + comboBonus;
    this.score += points;
    this.scoreText.setText(`Score: ${this.score}`);

    if (this.comboCount >= 2) {
      this.comboText.setText(`Combo x${this.comboCount} (+${points})`);
      this.comboText.setAlpha(1);
      this.tweens.add({
        targets: this.comboText,
        alpha: 0.25,
        duration: 450,
      });
    }

    this.applyDifficulty();
    this.repositionCollectible(this.target, "targetMoveTween", true);
    this.cameras.main.shake(80, 0.004 + comboBonus * 0.0015);
    this.tweens.add({
      targets: this.scoreText,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 90,
      yoyo: true,
    });

    const tone = 460 + Math.min(this.comboCount, 8) * 45;
    playTone(this, tone, 0.06, "triangle", 0.04);
  }

  collectRiskTarget() {
    if (!this.roundActive || this.gameOver || this.isPaused) {
      return;
    }

    this.score += 5;
    this.timeLeft = Math.max(1, this.timeLeft - 3);
    this.comboCount = 0;
    this.lastCollectTime = -Infinity;
    this.scoreText.setText(`Score: ${this.score}`);
    this.timeText.setText(`Time: ${this.timeLeft}`);
    this.timeText.setColor("#ff8e8e");
    this.feedbackText.setText("Risk Orb: +5 score, -3s");
    this.feedbackText.setAlpha(1);
    this.tweens.add({ targets: this.feedbackText, alpha: 0.15, duration: 700 });
    this.comboText.setAlpha(0);

    this.applyDifficulty();
    this.repositionCollectible(this.riskTarget, "riskMoveTween", true, 140);
    this.cameras.main.shake(110, 0.009);
    playTone(this, 250, 0.07, "sawtooth", 0.05);
    playTone(this, 640, 0.04, "triangle", 0.03);
  }

  applyDifficulty() {
    const elapsedRatio = 1 - this.timeLeft / ROUND_SECONDS;
    const scoreFactor = Math.min(this.score / 55, 1);
    const intensity = Phaser.Math.Clamp(elapsedRatio * 0.7 + scoreFactor * 0.3, 0, 1);

    this.currentMoveDuration = Phaser.Math.Linear(1200, 410, intensity);
    this.currentTargetScale = Phaser.Math.Linear(1, 0.62, intensity);
    this.target.setScale(this.currentTargetScale);
    this.riskTarget.setScale(this.currentTargetScale * 0.92);
  }

  repositionCollectible(targetSprite, tweenKey, animateMove, extraSpeed = 0) {
    const margin = 36 + Math.floor(this.currentTargetScale * 22);
    const nextX = Phaser.Math.Between(margin, GAME_WIDTH - margin);
    const nextY = Phaser.Math.Between(margin, GAME_HEIGHT - margin);

    if (!animateMove || !this.roundActive || this.isPaused) {
      targetSprite.setPosition(nextX, nextY);
      return;
    }

    if (this[tweenKey]) {
      this[tweenKey].stop();
    }
    this[tweenKey] = this.tweens.add({
      targets: targetSprite,
      x: nextX,
      y: nextY,
      duration: Math.max(220, this.currentMoveDuration - extraSpeed),
      ease: "Sine.easeInOut",
    });
  }

  stopTargetMotion() {
    if (this.targetMoveTween) {
      this.targetMoveTween.stop();
      this.targetMoveTween = null;
    }
    if (this.riskMoveTween) {
      this.riskMoveTween.stop();
      this.riskMoveTween = null;
    }
  }

  togglePause(forceState) {
    if (!this.roundActive || this.gameOver) {
      return;
    }

    const nextState = typeof forceState === "boolean" ? forceState : !this.isPaused;
    this.isPaused = nextState;
    this.pauseOverlay.setVisible(this.isPaused);
    this.pauseText.setText(this.isPaused ? "Paused" : "Pause");
    this.player.body.moves = !this.isPaused;
    this.player.setAcceleration(0, 0);
    if (this.isPaused) {
      this.player.setVelocity(0, 0);
      this.hideJoystick();
      this.stopTargetMotion();
      playTone(this, 190, 0.06, "square", 0.03);
    } else {
      this.repositionCollectible(this.target, "targetMoveTween", true);
      this.repositionCollectible(this.riskTarget, "riskMoveTween", true, 120);
      playTone(this, 460, 0.05, "sine", 0.025);
    }
  }

  hideJoystick() {
    this.joystickPointerId = null;
    this.joystickVector.set(0, 0);
    this.joystickBase.setVisible(false);
    this.joystickKnob.setVisible(false);
  }

  endGame() {
    this.gameOver = true;
    this.roundActive = false;
    this.isPaused = false;
    this.stopRoundTimer();
    this.stopTargetMotion();

    this.player.setVelocity(0, 0);
    this.player.setAcceleration(0, 0);
    this.player.body.moves = false;
    this.target.disableBody(true, true);
    this.riskTarget.disableBody(true, true);
    this.comboText.setAlpha(0);
    this.feedbackText.setAlpha(0);
    this.pauseOverlay.setVisible(false);
    this.pauseText.setVisible(false);
    this.hideJoystick();
    playTone(this, 170, 0.12, "sawtooth", 0.038);

    if (this.score > this.highScore) {
      this.highScore = this.score;
      saveHighScore(this.highScore);
      this.highScoreText.setText(`Best: ${this.highScore}`);
    }

    this.finalScoreText.setText(`Final Score: ${this.score}`);
    this.finalBestText.setText(`Best: ${this.highScore}`);
    this.finalComboText.setText(`Best Combo: x${this.bestCombo}`);
    this.endOverlay.setVisible(true);
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey.ESC) || Phaser.Input.Keyboard.JustDown(this.pauseKey.P)) {
      this.togglePause();
    }

    if (!this.roundActive || this.gameOver || this.isPaused) {
      return;
    }

    const force = 800;
    const keyboardX = (this.cursors.right.isDown || this.wasd.D.isDown ? 1 : 0) - (this.cursors.left.isDown || this.wasd.A.isDown ? 1 : 0);
    const keyboardY = (this.cursors.down.isDown || this.wasd.S.isDown ? 1 : 0) - (this.cursors.up.isDown || this.wasd.W.isDown ? 1 : 0);
    const joystickX = this.joystickVector.x;
    const joystickY = this.joystickVector.y;
    const ax = Phaser.Math.Clamp(keyboardX + joystickX, -1, 1) * force;
    const ay = Phaser.Math.Clamp(keyboardY + joystickY, -1, 1) * force;

    this.player.setAcceleration(ax, ay);
  }
}
