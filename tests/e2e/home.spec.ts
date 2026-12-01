import { expect, test } from "@playwright/test";

test("affiche l'accueil POF", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Aujourd'hui" }),
  ).toBeVisible();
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
  await page.goto("/");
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
