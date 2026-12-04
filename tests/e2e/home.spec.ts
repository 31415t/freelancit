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

test("filtre les projets par plusieurs statuts sans réduire leurs effectifs", async ({
  page,
}) => {
  await page.goto("/projets");
  const filters = page.getByRole("group", { name: "Filtrer par statut" });
  const paused = filters.getByRole("button", { name: /^En pause/ });
  const pausedCount = await paused.locator("span").nth(1).textContent();

  await filters.getByRole("button", { name: /^Actifs/ }).click();
  await expect(paused).toContainText(pausedCount ?? "");
  await expect(paused).toHaveAttribute("aria-pressed", "false");

  await paused.click();
  await expect(paused).toHaveAttribute("aria-pressed", "true");
  await expect(
    filters.getByRole("button", { name: /^Actifs/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/statut=active&statut=paused/);
  await expect(
    page.getByRole("link", { name: "Montage lancement" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Identité visuelle" }),
  ).toHaveCount(0);
});

test("recalcule les effectifs, réinitialise les filtres et pagine par cinq", async ({
  page,
}) => {
  await page.goto("/projets?client=client-atlas");
  const filters = page.getByRole("group", { name: "Filtrer par statut" });
  const allStatuses = filters.getByRole("button", { name: /^Tous/ });
  const clientFilter = page.getByRole("combobox", {
    name: "Filtrer par client",
  });
  const categoryFilter = page.getByRole("combobox", {
    name: "Filtrer par catégorie",
  });

  await expect(clientFilter).toHaveValue("client-atlas");
  await expect(allStatuses).toContainText("5");
  await page.goto("/projets?client=client-atlas&categorie=cat-web");
  await expect(categoryFilter).toHaveValue("cat-web");
  await expect(allStatuses).toContainText("3");
  await page
    .getByRole("searchbox", { name: "Rechercher un projet" })
    .fill("Maintenance");
  await expect(allStatuses).toContainText("1");
  await expect(filters.getByRole("button", { name: /^Actifs/ })).toContainText(
    "1",
  );

  await filters.getByRole("button", { name: /^Terminés/ }).click();
  await expect(filters.getByRole("button", { name: /^Actifs/ })).toContainText(
    "1",
  );
  await expect(page.getByRole("status")).toHaveText("Affichage de 0 projet");

  await page.getByRole("button", { name: "Réinitialiser les filtres" }).click();
  await expect(
    page.getByRole("searchbox", { name: "Rechercher un projet" }),
  ).toHaveValue("");
  await expect(clientFilter).toHaveValue("");
  await expect(categoryFilter).toHaveValue("");
  await expect(allStatuses).toContainText("6");
  await expect(page.getByRole("status")).toHaveText(
    "Affichage de 1-5 sur 6 projets",
  );

  await page
    .getByRole("navigation", { name: "Pagination des projets" })
    .getByRole("button", { name: "Suivant" })
    .click();
  await expect(page.getByRole("status")).toHaveText(
    "Affichage de 6-6 sur 6 projets",
  );
  await expect(
    page.getByRole("link", { name: "Portfolio personnel" }),
  ).toBeVisible();
});

test("affiche le suivi quotidien", async ({ page }) => {
  await page.goto("/aujourdhui");
  await expect(
    page.getByRole("heading", { name: "Aujourd'hui" }),
  ).toBeVisible();
  await expect(page.getByText("Refonte du site Atlas")).toBeVisible();
  await expect(
    page.getByText(/Échéance : 2026-12-10 · Dans \d+ jours/),
  ).toBeVisible();
  await expect(page.getByText("Sans échéance").first()).toBeVisible();
});

test("garde les choix en brouillon puis valide et résume la journée", async ({
  page,
}) => {
  await page.goto("/aujourdhui");
  const projectRow = page.locator("article").filter({
    has: page.getByRole("link", {
      name: "Refonte du site Atlas",
      exact: true,
    }),
  });
  const advancement = projectRow.getByRole("button", { name: "Avancement" });
  const completion = projectRow.getByRole("button", {
    name: "Marquer comme terminé",
  });
  const initialWorked =
    (await advancement.getAttribute("aria-pressed")) === "true";

  if (initialWorked) {
    await advancement.click();
    await page.getByRole("button", { name: "Valider la journée" }).click();
    await page.getByRole("button", { name: "Retour à Aujourd'hui" }).click();
  }

  await expect(advancement).toHaveAttribute("aria-pressed", "false");
  await completion.click();
  await expect(advancement).toHaveAttribute("aria-pressed", "true");
  await expect(completion).toHaveAttribute("aria-pressed", "true");
  await completion.click();
  await expect(completion).toHaveAttribute("aria-pressed", "false");
  await expect(advancement).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  const reloadedRow = page.locator("article").filter({
    has: page.getByRole("link", {
      name: "Refonte du site Atlas",
      exact: true,
    }),
  });
  await expect(
    reloadedRow.getByRole("button", { name: "Avancement" }),
  ).toHaveAttribute("aria-pressed", "false");

  await reloadedRow.getByRole("button", { name: "Avancement" }).click();
  await page.getByRole("button", { name: "Valider la journée" }).click();
  await expect(
    page.getByRole("heading", { name: "Journée validée" }),
  ).toBeVisible();
  await expect(page.getByText("Travail effectué sur 1 projet.")).toBeVisible();

  await page.getByRole("button", { name: "Retour à Aujourd'hui" }).click();
  const updatedRow = page.locator("article").filter({
    has: page.getByRole("link", {
      name: "Refonte du site Atlas",
      exact: true,
    }),
  });
  await expect(
    updatedRow.getByRole("button", { name: "Avancement" }),
  ).toHaveAttribute("aria-pressed", "true");
  await updatedRow.getByRole("button", { name: "Avancement" }).click();
  await page.getByRole("button", { name: "Valider la journée" }).click();
  await expect(
    page.getByText(/Travail effectué|projet marqué comme terminé/),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Retour à Aujourd'hui" }).click();
});

test("affiche les mouvements financiers", async ({ page }) => {
  await page.goto("/finances");
  await expect(page.getByRole("heading", { name: "Finances" })).toBeVisible();
  await expect(
    page.getByText("Acompte", { exact: false }).first(),
  ).toBeVisible();
});

test("affiche la gestion des dépenses et des échéances récurrentes", async ({
  page,
}) => {
  await page.goto("/finances?section=expenses");
  await expect(page.getByRole("link", { name: "Dépenses" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByRole("button", { name: "Ajouter une dépense" }).click();
  await expect(
    page.getByRole("heading", { name: "Ajouter une dépense" }),
  ).toBeVisible();
  await expect(page.getByLabel("Taux vers devise de base")).toHaveValue("1");
  await page.getByRole("button", { name: "Annuler" }).click();

  await page.getByRole("link", { name: "Récurrences" }).click();
  await expect(
    page.getByRole("heading", { name: "Échéances à traiter" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Ajouter une règle" }),
  ).toBeVisible();
  const desktopNavigation = page.getByRole("navigation", {
    name: "Navigation principale",
  });
  const navigation = (await desktopNavigation.isVisible())
    ? desktopNavigation
    : page.getByRole("navigation", { name: "Navigation mobile" });
  await expect(navigation).toContainText("2");
});

test("avertit du solde restant et permet de choisir la date de livraison", async ({
  page,
}) => {
  await page.goto("/projets/project-active");
  await page.getByRole("button", { name: "Terminer" }).click();
  await expect(
    page.getByRole("heading", { name: "Terminer le projet" }),
  ).toBeVisible();
  await expect(page.getByLabel("Date de livraison")).toHaveValue(
    /^\d{4}-\d{2}-\d{2}$/,
  );
  await expect(
    page.getByText(/Un solde de 450\.00 USD reste à recevoir/),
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
