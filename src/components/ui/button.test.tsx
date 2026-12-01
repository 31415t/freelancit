import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "./badge";
import { Button } from "./button";

describe("composants UI", () => {
  it("rend un bouton avec son libellé", () => {
    render(<Button>Ajouter</Button>);
    expect(screen.getByRole("button", { name: "Ajouter" })).toBeVisible();
  });

  it("rend un badge accessible", () => {
    render(<Badge tone="success">Actif</Badge>);
    expect(screen.getByText("Actif")).toBeVisible();
  });
});
