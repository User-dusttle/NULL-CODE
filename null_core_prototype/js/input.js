// ============================================================
// 输入事件
// ============================================================

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();

  game.mouse.x = event.clientX - rect.left + (game.mode === "endless" ? (game.camera?.x || 0) : 0);
  game.mouse.y = event.clientY - rect.top + (game.mode === "endless" ? (game.camera?.y || 0) : 0);
}

canvas.addEventListener("pointermove", event => {
  pointerPosition(event);
  game.mouse.inside = true;
});

canvas.addEventListener("pointerenter", () => {
  game.mouse.inside = true;
});

canvas.addEventListener("pointerleave", () => {
  game.mouse.inside = false;
  game.mouse.down = false;
});

canvas.addEventListener("pointerdown", event => {
  if (event.button !== 0) return;

  pointerPosition(event);
  game.mouse.down = true;

  canvas.setPointerCapture?.(event.pointerId);
});

window.addEventListener("pointerup", event => {
  if (event.button === 0) {
    game.mouse.down = false;
  }
});

// 文本输入保护：密码、邮箱、普通输入框获得焦点时，不拦截用户输入，
// 也不把输入字符当作战斗按键（例如 Q/E/R 技能、WASD 移动、空格冲刺）。
function isTextInputTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]'
    )
  );
}

window.addEventListener("keydown", event => {
  const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
  if (!key) return;

  if (isTextInputTarget(event.target)) {
    // 防止输入期间按键状态残留，尤其是焦点切换时。
    game.keys.delete(key);
    return;
  }

  if (
    [
      "w", "a", "s", "d",
      " ", "arrowup", "arrowdown",
      "arrowleft", "arrowright",
    ].includes(key)
  ) {
    event.preventDefault();
  }

  game.keys.add(key);

  if (event.repeat) return;

  if (key === " " || key === "spacebar") {
    useDash();
  }

  if (key === "e") {
    useSkill();
  }
  if (key === "r") { if (game.character === "nian") useNewYearR(); else if (game.character === "traveller") useTravellerR(); else if (game.character === "judge") useJudgeR(); else if (game.character === "mechanist") useMechanistR(); else useParadoxR(); }

  if (key === "q") {
    useUltimate();
  }

  if (key === "escape") {
    togglePause();
  }
});

window.addEventListener("keyup", event => {
  const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
  if (!key) return;
  game.keys.delete(key);
});

window.addEventListener("blur", () => {
  game.keys.clear();
  game.mouse.down = false;

  if (game.running && !game.paused) {
    togglePause(true);
  }
});

// ============================================================
// UI 按钮
// ============================================================

ui.startButton.addEventListener("click", startCurrentMode);
ui.restartButton.addEventListener("click", startCurrentMode);

ui.resumeButton.addEventListener(
  "click",
  () => togglePause(false)
);

ui.pauseButton.addEventListener(
  "click",
  () => togglePause()
);

// 启动
resizeCanvas();
requestAnimationFrame(frame);

