// Punto de entrada del frontend. Solo arranca la pantalla principal;
// la lógica de cada funcionalidad vive en su propia carpeta (src/boards,
// src/strokes, src/users, src/tags, src/board_tags).
import { startBoardView } from '../../boards/board.view.ts';

startBoardView();
