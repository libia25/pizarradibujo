/* Lumina · JavaScript puro, sin dependencias. */
(() => {
  "use strict";

  const STORAGE_KEY = "lumina.boards.v1";
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const page = document.body.dataset.page || "";

  function emptyStore() {
    return { boards: [], activeId: null };
  }

  function loadStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyStore();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.boards)) return emptyStore();
      return {
        boards: parsed.boards.filter((board) => board && typeof board.id === "string"),
        activeId: typeof parsed.activeId === "string" ? parsed.activeId : null,
      };
    } catch (_error) {
      return emptyStore();
    }
  }

  function persist(store) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      return true;
    } catch (_error) {
      return false;
    }
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function makeId() {
    return "b-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function makeBoard(id) {
    return {
      id: id || makeId(),
      title: "Pizarra sin título",
      updatedAt: new Date().toISOString(),
      strokes: [],
    };
  }

  function createBoard() {
    const store = loadStore();
    const board = makeBoard();
    store.boards.unshift(board);
    store.activeId = board.id;
    persist(store);
    return board;
  }

  function openBoard(id) {
    window.location.href = "./detalle.html?id=" + encodeURIComponent(id);
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "sin fecha";
    return new Intl.DateTimeFormat("es", {
      day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
    }).format(date);
  }

  function pointAt(normalized, width, height) {
    return { x: normalized.x * width, y: normalized.y * height };
  }

  function drawStrokes(ctx, strokes, width, height) {
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    strokes.forEach((stroke) => {
      if (!stroke || !Array.isArray(stroke.points) || stroke.points.length === 0) return;
      const first = pointAt(stroke.points[0], width, height);
      const last = pointAt(stroke.points[stroke.points.length - 1], width, height);
      ctx.strokeStyle = stroke.color || "#101426";
      ctx.lineWidth = stroke.size || 4;
      if (stroke.tool === "rect") {
        ctx.strokeRect(
          Math.min(first.x, last.x), Math.min(first.y, last.y),
          Math.abs(last.x - first.x), Math.abs(last.y - first.y)
        );
        return;
      }
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      if (stroke.tool === "line") {
        ctx.lineTo(last.x, last.y);
      } else {
        stroke.points.slice(1).forEach((item) => {
          const next = pointAt(item, width, height);
          ctx.lineTo(next.x, next.y);
        });
        if (stroke.points.length === 1) ctx.lineTo(first.x + 0.01, first.y);
      }
      ctx.stroke();
    });
    ctx.restore();
  }

  function makeBoardCard(board) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    const thumb = document.createElement("canvas");
    const meta = document.createElement("div");
    const title = document.createElement("h3");
    const info = document.createElement("p");
    const ctx = thumb.getContext("2d");

    link.className = "board-card";
    link.href = "./detalle.html?id=" + encodeURIComponent(board.id);
    thumb.className = "board-thumb";
    thumb.width = 320;
    thumb.height = 200;
    thumb.setAttribute("aria-hidden", "true");
    meta.className = "board-meta";
    title.textContent = board.title || "Pizarra sin título";
    info.textContent = formatDate(board.updatedAt) + " · " + (board.strokes ? board.strokes.length : 0) + " trazos";
    if (ctx) drawStrokes(ctx, board.strokes || [], thumb.width, thumb.height);
    meta.append(title, info);
    link.append(thumb, meta);
    item.append(link);
    return item;
  }

  function setupMenu() {
    const button = document.querySelector(".menu-toggle");
    const nav = document.getElementById("site-nav");
    if (!button || !nav) return;
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
  }

  function setupNewBoardButtons() {
    document.querySelectorAll("[data-new-board]").forEach((element) => {
      element.addEventListener("click", (event) => {
        event.preventDefault();
        const board = createBoard();
        openBoard(board.id);
      });
    });
  }

  function byRecent(a, b) {
    return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
  }

  function initHome() {
    const list = document.getElementById("recent-list");
    const hero = document.getElementById("hero-canvas");
    const heroCtx = hero && hero.getContext("2d");
    if (heroCtx) {
      drawStrokes(heroCtx, [
        { tool: "line", color: "#5B4BFF", size: 8, points: [{ x: 0.08, y: 0.75 }, { x: 0.42, y: 0.25 }] },
        { tool: "rect", color: "#FFB020", size: 8, points: [{ x: 0.46, y: 0.3 }, { x: 0.9, y: 0.78 }] },
        { tool: "pencil", color: "#101426", size: 6, points: [{ x: 0.1, y: 0.88 }, { x: 0.3, y: 0.68 }, { x: 0.55, y: 0.9 }, { x: 0.9, y: 0.62 }] },
      ], hero.width, hero.height);
    }
    if (!list) return;
    const boards = loadStore().boards.slice().sort(byRecent).slice(0, 3);
    list.replaceChildren();
    if (boards.length === 0) {
      const empty = document.createElement("li");
      empty.className = "card muted";
      empty.textContent = "Todavía no hay pizarras. Pulsa «Abrir lienzo» para crear la primera.";
      list.append(empty);
      return;
    }
    boards.forEach((board) => list.append(makeBoardCard(board)));
  }

  function initList() {
    const search = document.getElementById("board-search");
    const filter = document.getElementById("board-filter");
    const grid = document.getElementById("board-grid");
    const empty = document.getElementById("empty-state");
    const count = document.getElementById("result-count");
    if (!search || !filter || !grid || !empty || !count) return;

    function render() {
      const query = search.value.trim().toLocaleLowerCase("es");
      const mode = filter.value;
      const boards = loadStore().boards.filter((board) => {
        const matchesTitle = (board.title || "").toLocaleLowerCase("es").includes(query);
        const isRecent = Date.now() - Date.parse(board.updatedAt) < WEEK_MS;
        const isEmpty = !board.strokes || board.strokes.length === 0;
        const matchesFilter = mode === "all" || (mode === "recent" && isRecent) || (mode === "empty" && isEmpty);
        return matchesTitle && matchesFilter;
      }).sort(byRecent);

      grid.replaceChildren();
      boards.forEach((board) => grid.append(makeBoardCard(board)));
      empty.hidden = boards.length > 0;
      count.textContent = boards.length === 1 ? "1 pizarra encontrada" : boards.length + " pizarras encontradas";
    }

    search.addEventListener("input", render);
    filter.addEventListener("change", render);
    render();
  }

  function exportPng(title, strokes) {
    const width = 1280;
    const height = 800;
    const output = document.createElement("canvas");
    output.width = width;
    output.height = height;
    const ctx = output.getContext("2d");
    if (!ctx) return;
    drawStrokes(ctx, strokes, width, height);
    const link = document.createElement("a");
    const name = (title || "lumina-pizarra").toLocaleLowerCase("es")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "lumina-pizarra";
    link.download = name + ".png";
    link.href = output.toDataURL("image/png");
    document.body.append(link);
    link.click();
    link.remove();
  }

  function initEditor() {
    const canvas = document.getElementById("drawing-canvas");
    const titleInput = document.getElementById("board-title");
    const status = document.getElementById("save-status");
    const sizeInput = document.getElementById("brush-size");
    const sizeOutput = document.getElementById("size-output");
    const undoButton = document.querySelector('[data-action="undo"]');
    const redoButton = document.querySelector('[data-action="redo"]');
    if (!canvas || !titleInput || !status || !sizeInput || !sizeOutput) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      status.textContent = "Tu navegador no admite canvas.";
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const store = loadStore();
    let board = store.boards.find((item) => item.id === params.get("id")) || store.boards[0];
    if (!board) {
      board = makeBoard(params.get("id") || "");
      store.boards.unshift(board);
    }
    store.activeId = board.id;
    persist(store);

    let strokes = clone(board.strokes || []);
    let history = [clone(strokes)];
    let historyIndex = 0;
    let current = null;
    let tool = "pencil";
    let color = "#101426";
    let size = Number(sizeInput.value);
    titleInput.value = board.title || "";

    function paint() {
      const rect = canvas.getBoundingClientRect();
      drawStrokes(ctx, strokes, rect.width, rect.height);
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * ratio));
      canvas.height = Math.max(1, Math.round(rect.height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    }

    function refreshHistoryButtons() {
      if (undoButton) undoButton.disabled = historyIndex === 0;
      if (redoButton) redoButton.disabled = historyIndex === history.length - 1;
    }

    function sync() {
      board.title = titleInput.value.trim() || "Pizarra sin título";
      board.strokes = clone(strokes);
      board.updatedAt = new Date().toISOString();
      const saved = persist(store);
      status.classList.toggle("is-error", !saved);
      status.textContent = saved ? "Guardado · " + formatDate(board.updatedAt) : "No se pudo guardar";
    }

    function commit() {
      history = history.slice(0, historyIndex + 1);
      history.push(clone(strokes));
      historyIndex = history.length - 1;
      refreshHistoryButtons();
      paint();
      sync();
    }

    function travel(step) {
      const next = historyIndex + step;
      if (next < 0 || next >= history.length) return;
      historyIndex = next;
      strokes = clone(history[historyIndex]);
      refreshHistoryButtons();
      paint();
      sync();
    }

    function relativePoint(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
        y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
      };
    }

    canvas.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (_error) {
        /* El navegador puede rechazar capturar un puntero sintético. */
      }
      current = {
        tool: tool,
        color: tool === "eraser" ? "#FFFFFF" : color,
        size: tool === "eraser" ? size * 3 : size,
        points: [relativePoint(event)],
      };
      strokes.push(current);
      paint();
    });

    canvas.addEventListener("pointermove", (event) => {
      if (!current) return;
      event.preventDefault();
      const point = relativePoint(event);
      if (current.tool === "rect" || current.tool === "line") current.points[1] = point;
      else current.points.push(point);
      paint();
    });

    function endStroke(event) {
      if (!current) return;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      current = null;
      commit();
    }

    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);

    document.querySelectorAll("[data-tool]").forEach((button) => {
      button.addEventListener("click", () => {
        tool = button.dataset.tool;
        document.querySelectorAll("[data-tool]").forEach((other) => {
          const active = other === button;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-pressed", String(active));
        });
      });
    });

    document.querySelectorAll("[data-color]").forEach((button) => {
      button.addEventListener("click", () => {
        color = button.dataset.color;
        document.querySelectorAll("[data-color]").forEach((other) => {
          const active = other === button;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-pressed", String(active));
        });
      });
    });

    sizeInput.addEventListener("input", () => {
      size = Number(sizeInput.value);
      sizeOutput.textContent = size + " px";
    });

    document.querySelectorAll("[data-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.action;
        if (action === "undo") travel(-1);
        if (action === "redo") travel(1);
        if (action === "clear") {
          strokes = [];
          commit();
        }
        if (action === "save") sync();
        if (action === "export") exportPng(titleInput.value, strokes);
      });
    });

    window.addEventListener("resize", resize);
    titleInput.addEventListener("change", sync);
    refreshHistoryButtons();
    resize();
  }

  setupMenu();
  setupNewBoardButtons();
  if (page === "home") initHome();
  if (page === "list") initList();
  if (page === "editor") initEditor();
})();
