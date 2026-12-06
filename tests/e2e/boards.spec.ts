// Prueba de extremo a extremo (E2E): un navegador real usa Lumina como una persona.
// Ejecuta:  npm run test:e2e   (la primera vez: npx playwright install chromium)
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  await request.post('/api/users', {
    data: { name: 'Libia E2E', email: `e2e-${Date.now()}@lumina.test` },
  });
});

test('crea una pizarra, abre el editor y la elimina', async ({ page }) => {
  const title = `Pizarra E2E ${Date.now()}`;

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('#new-board-owner')).toBeEnabled();

  await page.locator('#new-board-title').fill(title);
  await page.getByRole('button', { name: 'Crear pizarra' }).click();

  await expect(page.locator('#editor')).toBeVisible();
  await expect(page.locator('#editor-title')).toHaveText(title);
  await expect(page.locator('#save-status')).toContainText('trazos guardados');

  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('#delete-board').click();
  await expect(page.locator('#board-grid')).not.toContainText(title);
});

test('muestra un error si el título está vacío', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#new-board-owner')).toBeEnabled();
  await page.getByRole('button', { name: 'Crear pizarra' }).click();
  await expect(page.locator('#form-error')).toHaveText('El título es obligatorio');
});
