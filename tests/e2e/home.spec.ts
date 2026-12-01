import { expect, test } from "@playwright/test";

test("affiche l'accueil POF", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Tableau de bord" }),
  ).toBeVisible();
  await expect(page.getByText("Encaissé du mois")).toBeVisible();
  await expect(page.getByText("Gagné du mois")).toBeVisible();
});

test("affiche la liste et le détail des projets", async ({ page }) => {
  await page.goto("/projets");
  await expect(page.getByRole("heading", { name: "Projets" })).toBeVisible();
  await page.goto("/projets/project-active");
  await expect(
    page.getByRole("heading", { name: "Refonte du site Atlas" }),
  ).toBeVisible();
});

test("affiche le suivi quotidien", async ({ page }) => {
  await page.goto("/aujourdhui");
  await expect(
    page.getByRole("heading", { name: "Aujourd'hui" }),
  ).toBeVisible();
  await expect(page.getByText("Refonte du site Atlas")).toBeVisible();
});

test("affiche les mouvements financiers", async ({ page }) => {
  await page.goto("/finances");
  await expect(page.getByRole("heading", { name: "Finances" })).toBeVisible();
  await expect(
    page.getByText("Acompte", { exact: false }).first(),
  ).toBeVisible();
});

test("télécharge les trois exports CSV", async ({ page }) => {
  await page.goto("/finances");

  for (const [label, expectedFile] of [
    ["Projets", "pof-projets.csv"],
    ["Paiements", "pof-paiements.csv"],
    ["Dépenses", "pof-depenses.csv"],
  ]) {
    const downloadPromise = page.waitForEvent("download");
    await page
      .getByRole("button", { name: `Exporter ${label} en CSV` })
      .click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(expectedFile);
  }
});

test("ouvre l'édition d'un mouvement financier", async ({ page }) => {
  await page.goto("/finances");
  await page
    .getByRole("button", { name: "Modifier versement" })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Modifier le mouvement" }),
  ).toBeVisible();
  await expect(page.getByLabel("Montant")).toBeVisible();
});

test("affiche les statistiques par projet, catégorie, client et mois", async ({
  page,
}) => {
  await page.goto("/stats");
  await expect(
    page.getByRole("heading", { name: "Statistiques" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Par projet" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Par catégorie" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Par client" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Par mois" })).toBeVisible();
});
