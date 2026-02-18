export function createButton(scene, { x, y, width, height, label, onClick }) {
  const background = scene.add.rectangle(x, y, width, height, 0x2f73ff, 0.95);
  background.setStrokeStyle(2, 0xcde2ff, 0.8);
  background.setInteractive({ useHandCursor: true });
  background.on("pointerover", () => background.setFillStyle(0x4685ff, 1));
  background.on("pointerout", () => background.setFillStyle(0x2f73ff, 0.95));
  background.on("pointerdown", () => background.setFillStyle(0x1d58d7, 1));
  background.on("pointerup", () => {
    background.setFillStyle(0x4685ff, 1);
    onClick();
  });

  const text = scene.add.text(x, y, label, {
    fontFamily: "Verdana, sans-serif",
    fontSize: "24px",
    color: "#ffffff",
  });
  text.setOrigin(0.5);
  text.setDepth(background.depth + 1);

  return [background, text];
}
