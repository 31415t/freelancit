import { describe, expect, it } from "vitest";

import { serializeCsv } from "./csv";

describe("CSV", () => {
  it("quotes fields and escapes quotes, commas, and line breaks", () => {
    expect(
      serializeCsv([
        ["nom", "note"],
        ["Projet, design", 'Ligne 1\nIl a dit "oui"'],
      ]),
    ).toBe('"nom","note"\r\n"Projet, design","Ligne 1\nIl a dit ""oui"""');
  });

  it("neutralizes spreadsheet formulas in text fields", () => {
    expect(serializeCsv([["=SUM(A1:A2)", " +cmd", "@HYPERLINK"]])).toBe(
      `"'=SUM(A1:A2)","' +cmd","'@HYPERLINK"`,
    );
  });
});
