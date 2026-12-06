/* Lumina · JavaScript puro, sin dependencias. */
(() => {
  "use strict";

  const STORAGE_KEY = "lumina.boards.v1";
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const DEFAULT_BACKGROUND = "#FFFFFF";
  const page = document.body.dataset.page || "";

  function emptyStore() {
    return { boards: [], activeId: null };
  }

  function normalizeBoard(board) {
    const legacyTools = { rect: "rectangle", line: "line" };
    const strokes = Array.isArray(board.strokes)
      ? board.strokes.map((stroke) => ({
          ...stroke,
          tool: legacyTools[stroke.tool] || stroke.tool,
        }))
      : [];
    return {
      id: board.id,
      title: board.title || "Pizarra sin título",
      updatedAt: board.updatedAt || new Date().toISOString(),
      strokes,
      background: typeof board.background === "string" ? board.background : DEFAULT_BACKGROUND,
      grid: board.grid !== false,
    };
  }

  function loadStore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyStore();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.boards)) return emptyStore();
      return {
        boards: parsed.boards
          .filter((board) => board && typeof board.id === "string")
          .map(normalizeBoard),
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
      background: DEFAULT_BACKGROUND,
      grid: true,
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

  function duplicateBoard(board) {
    const store = loadStore();
    const copy = {
      ...clone(board),
      id: makeId(),
      title: board.title + " (copia)",
      updatedAt: new Date().toISOString(),
    };
    store.boards.unshift(copy);
    persist(store);
    return copy;
  }

  function deleteBoard(id) {
    const store = loadStore();
    store.boards = store.boards.filter((board) => board.id !== id);
    if (store.activeId === id) store.activeId = null;
    persist(store);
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

  function drawBackground(ctx, width, height, options) {
    const background = options.background || DEFAULT_BACKGROUND;
    ctx.save();
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    if (options.grid) {
      const step = width > 700 ? 32 : 20;
      ctx.fillStyle = background === "#101426"
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(16, 20, 38, 0.12)";
      for (let x = step; x < width; x += step) {
        for (let y = step; y < height; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawStroke(ctx, stroke, width, height, options) {
    if (!stroke || !Array.isArray(stroke.points) || stroke.points.length === 0) return;
    const first = pointAt(stroke.points[0], width, height);
    const last = pointAt(stroke.points[stroke.points.length - 1], width, height);
    const isEraser = stroke.tool === "eraser";
    const color = isEraser ? (options.background || DEFAULT_BACKGROUND) : (stroke.color || "#101426");

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = stroke.size || 4;

    if (stroke.tool === "highlighter") {
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = (stroke.size || 4) * 3;
    }

    if (stroke.tool === "text") {
      ctx.font = `600 ${Math.max(16, (stroke.size || 4) * 4)}px system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      ctx.fillText(stroke.text || "", first.x, first.y);
      ctx.restore();
      return;
    }

    if (stroke.tool === "rectangle") {
      ctx.strokeRect(
        Math.min(first.x, last.x), Math.min(first.y, last.y),
        Math.abs(last.x - first.x), Math.abs(last.y - first.y),
      );
    } else if (stroke.tool === "ellipse") {
      ctx.beginPath();
      ctx.ellipse(
        (first.x + last.x) / 2,
        (first.y + last.y) / 2,
        Math.abs(last.x - first.x) / 2 || 1,
        Math.abs(last.y - first.y) / 2 || 1,
        0, 0, Math.PI * 2,
      );
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      if (stroke.tool === "line" || stroke.tool === "arrow") {
        ctx.lineTo(last.x, last.y);
      } else {
        stroke.points.slice(1).forEach((item) => {
          const next = pointAt(item, width, height);
          ctx.lineTo(next.x, next.y);
        });
        if (stroke.points.length === 1) ctx.lineTo(first.x + 0.01, first.y);
      }
      ctx.stroke();

      if (stroke.tool === "arrow") {
        const angle = Math.atan2(last.y - first.y, last.x - first.x);
        const head = Math.max(12, ctx.lineWidth * 3);
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(last.x - head * Math.cos(angle - Math.PI / 6), last.y - head * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(last.x - head * Math.cos(angle + Math.PI / 6), last.y - head * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStrokes(ctx, strokes, width, height, options) {
    const settings = options || {};
    drawBackground(ctx, width, height, settings);
    strokes.forEach((stroke) => drawStroke(ctx, stroke, width, height, settings));
  }

  function renderThumb(canvas, board) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawStrokes(ctx, board.strokes || [], canvas.width, canvas.height, {
      background: board.background,
      grid: board.grid,
    });
  }

  function makeBoardCard(board, onChange) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    const thumb = document.createElement("canvas");
    const meta = document.createElement("div");
    const title = document.createElement("h3");
    const info = document.createElement("p");

    link.className = "board-card-link";
    link.href = "./detalle.html?id=" + encodeURIComponent(board.id);
    thumb.className = "board-thumb";
    thumb.width = 320;
    thumb.height = 200;
    thumb.setAttribute("aria-hidden", "true");
    meta.className = "board-meta";
    title.textContent = board.title || "Pizarra sin título";
    info.textContent = formatDate(board.updatedAt) + " · " + (board.strokes ? board.strokes.length : 0) + " trazos";
    renderThumb(thumb, board);
    meta.append(title, info);
    link.append(thumb, meta);
    item.append(link);

    if (onChange) {
      const actions = document.createElement("div");
      actions.className = "board-card-actions";

      const duplicate = document.createElement("button");
      duplicate.type = "button";
      duplicate.className = "button button-small";
      duplicate.textContent = "Duplicar";
      duplicate.addEventListener("click", () => {
        duplicateBoard(board);
        onChange();
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button button-small button-danger";
      remove.textContent = "Eliminar";
      remove.addEventListener("click", () => {
        if (!window.confirm("¿Eliminar la pizarra \"" + (board.title || "sin título") + "\"?")) return;
        deleteBoard(board.id);
        onChange();
      });

      actions.append(duplicate, remove);
      item.append(actions);
    }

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
        { tool: "arrow", color: "#5B4BFF", size: 7, points: [{ x: 0.1, y: 0.72 }, { x: 0.42, y: 0.28 }] },
        { tool: "rectangle", color: "#FFB020", size: 7, points: [{ x: 0.48, y: 0.2 }, { x: 0.9, y: 0.55 }] },
        { tool: "ellipse", color: "#168AAD", size: 7, points: [{ x: 0.5, y: 0.62 }, { x: 0.88, y: 0.9 }] },
        { tool: "pencil", color: "#101426", size: 5, points: [{ x: 0.12, y: 0.88 }, { x: 0.3, y: 0.7 }, { x: 0.52, y: 0.9 }, { x: 0.86, y: 0.68 }] },
      ], hero.width, hero.height, { background: "#FFFFFF", grid: true });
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
    const sort = document.getElementById("board-sort");
    const grid = document.getElementById("board-grid");
    const empty = document.getElementById("empty-state");
    const count = document.getElementById("result-count");
    if (!search || !filter || !sort || !grid || !empty || !count) return;

    function compare(a, b) {
      if (sort.value === "title") return (a.title || "").localeCompare(b.title || "", "es");
      if (sort.value === "oldest") return Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
      if (sort.value === "strokes") return (b.strokes ? b.strokes.length : 0) - (a.strokes ? a.strokes.length : 0);
      return byRecent(a, b);
    }

    function render() {
      const query = search.value.trim().toLocaleLowerCase("es");
      const mode = filter.value;
      const boards = loadStore().boards.filter((board) => {
        const matchesTitle = (board.title || "").toLocaleLowerCase("es").includes(query);
        const isRecent = Date.now() - Date.parse(board.updatedAt) < WEEK_MS;
        const isEmpty = !board.strokes || board.strokes.length === 0;
        const isBig = board.strokes && board.strokes.length >= 10;
        const matchesFilter =
          mode === "all" ||
          (mode === "recent" && isRecent) ||
          (mode === "empty" && isEmpty) ||
          (mode === "big" && isBig);
        return matchesTitle && matchesFilter;
      }).sort(compare);

      grid.replaceChildren();
      boards.forEach((board) => grid.append(makeBoardCard(board, render)));
      empty.hidden = boards.length > 0;
      count.textContent = boards.length === 1 ? "1 pizarra encontrada" : boards.length + " pizarras encontradas";
    }

    search.addEventListener("input", render);
    filter.addEventListener("change", render);
    sort.addEventListener("change", render);
    render();
  }

  function exportPng(title, board) {
    const width = 1600;
    const height = 1000;
    const output = document.createElement("canvas");
    output.width = width;
    output.height = height;
    const ctx = output.getContext("2d");
    if (!ctx) return;
    drawStrokes(ctx, board.strokes || [], width, height, {
      background: board.background,
      grid: board.grid,
    });

    const link = document.createElement("a");
    const name = (title || "lumina-pizarra").toLocaleLowerCase("es")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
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
    const backgroundSelect = document.getElementById("canvas-background");
    const gridToggle = document.getElementById("canvas-grid");
    const zoomOutput = document.getElementById("zoom-output");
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
    board.background = board.background || DEFAULT_BACKGROUND;
    board.grid = board.grid !== false;
    store.activeId = board.id;
    persist(store);

    let strokes = clone(board.strokes || []);
    let history = [clone(strokes)];
    let historyIndex = 0;
    let current = null;
    let tool = "pencil";
    let color = "#101426";
    let size = Number(sizeInput.value);
    let zoom = 1;
    titleInput.value = board.title || "";
    if (backgroundSelect) backgroundSelect.value = board.background;
    if (gridToggle) gridToggle.checked = board.grid;

    function setZoom(value) {
      zoom = Math.min(3, Math.max(0.5, Math.round(value * 10) / 10));
      if (zoomOutput) zoomOutput.textContent = Math.round(zoom * 100) + "%";
      paint();
    }

    function paint() {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      const cssWidth = Math.max(1, rect.width);
      const cssHeight = Math.max(1, rect.height);
      const targetWidth = Math.round(cssWidth * ratio);
      const targetHeight = Math.round(cssHeight * ratio);
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawBackground(ctx, cssWidth, cssHeight, { background: board.background, grid: board.grid });

      ctx.save();
      ctx.translate(cssWidth / 2, cssHeight / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-cssWidth / 2, -cssHeight / 2);
      const settings = { background: board.background };
      strokes.forEach((stroke) => drawStroke(ctx, stroke, cssWidth, cssHeight, settings));
      if (current) drawStroke(ctx, current, cssWidth, cssHeight, settings);
      ctx.restore();
    }

    function resize() {
      paint();
    }

    function refreshHistoryButtons() {
      if (undoButton) undoButton.disabled = historyIndex === 0;
      if (redoButton) redoButton.disabled = historyIndex === history.length - 1;
    }

    function sync() {
      board.title = titleInput.value.trim() || "Pizarra sin título";
      board.strokes = clone(strokes);
      board.background = backgroundSelect ? backgroundSelect.value : board.background;
      board.grid = gridToggle ? gridToggle.checked : board.grid;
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
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const localX = ((event.clientX - rect.left - centerX) / zoom) + centerX;
      const localY = ((event.clientY - rect.top - centerY) / zoom) + centerY;
      return {
        x: Math.min(1, Math.max(0, localX / Math.max(1, rect.width))),
        y: Math.min(1, Math.max(0, localY / Math.max(1, rect.height))),
      };
    }

    function selectTool(nextTool) {
      tool = nextTool;
      document.querySelectorAll("[data-tool]").forEach((button) => {
        const active = button.dataset.tool === tool;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      canvas.style.cursor = tool === "text" ? "text" : "crosshair";
    }

    canvas.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      const point = relativePoint(event);

      if (tool === "text") {
        const text = window.prompt("Escribe el texto que quieres colocar en el lienzo:", "");
        if (!text || !text.trim()) return;
        strokes.push({
          tool: "text",
          text: text.trim().slice(0, 120),
          color: color,
          size: size,
          points: [point],
        });
        commit();
        return;
      }

      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (_error) {
        /* El navegador puede rechazar capturar un puntero sintético. */
      }
      current = {
        tool: tool,
        color: tool === "eraser" ? board.background : color,
        size: tool === "eraser" ? size * 2.5 : size,
        points: tool === "pencil" || tool === "highlighter" || tool === "eraser" ? [point] : [point, point],
      };
      paint();
    });

    canvas.addEventListener("pointermove", (event) => {
      if (!current) return;
      event.preventDefault();
      const point = relativePoint(event);
      if (current.tool === "rectangle" || current.tool === "ellipse" || current.tool === "line" || current.tool === "arrow") {
        current.points[1] = point;
      } else {
        current.points.push(point);
      }
      paint();
    });

    function endStroke(event) {
      if (!current) return;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      strokes.push(current);
      current = null;
      commit();
    }

    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);

    canvas.addEventListener("wheel", (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      setZoom(zoom + (event.deltaY < 0 ? 0.1 : -0.1));
    }, { passive: false });

    document.querySelectorAll("[data-tool]").forEach((button) => {
      button.addEventListener("click", () => selectTool(button.dataset.tool));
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

    if (backgroundSelect) {
      backgroundSelect.addEventListener("change", () => {
        board.background = backgroundSelect.value;
        paint();
        sync();
      });
    }

    if (gridToggle) {
      gridToggle.addEventListener("change", () => {
        board.grid = gridToggle.checked;
        paint();
        sync();
      });
    }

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
        if (action === "export") exportPng(titleInput.value, board);
        if (action === "zoom-in") setZoom(zoom + 0.1);
        if (action === "zoom-out") setZoom(zoom - 0.1);
        if (action === "zoom-reset") setZoom(1);
      });
    });

    document.addEventListener("keydown", (event) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        travel(event.shiftKey ? 1 : -1);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        travel(1);
        return;
      }
      const shortcuts = {
        p: "pencil", h: "highlighter", e: "eraser", r: "rectangle",
        o: "ellipse", l: "line", a: "arrow", t: "text",
      };
      if (shortcuts[event.key.toLowerCase()]) selectTool(shortcuts[event.key.toLowerCase()]);
      if (event.key === "+" || event.key === "=") setZoom(zoom + 0.1);
      if (event.key === "-") setZoom(zoom - 0.1);
      if (event.key === "0") setZoom(1);
    });

    window.addEventListener("resize", resize);
    titleInput.addEventListener("change", sync);
    refreshHistoryButtons();
    setZoom(1);
    resize();
  }

  setupMenu();
  setupNewBoardButtons();
  if (page === "home") initHome();
  if (page === "list") initList();
  if (page === "editor") initEditor();
})();
