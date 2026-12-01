"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  exportExpensesCsv,
  exportPaymentsCsv,
  exportProjectsCsv,
  type ExportData,
} from "@/domain/exports";

const exports = [
  {
    id: "projects",
    label: "Projets",
    fileName: "pof-projets.csv",
    build: exportProjectsCsv,
  },
  {
    id: "payments",
    label: "Paiements",
    fileName: "pof-paiements.csv",
    build: exportPaymentsCsv,
  },
  {
    id: "expenses",
    label: "Dépenses",
    fileName: "pof-depenses.csv",
    build: exportExpensesCsv,
  },
] as const;

export function ExportButtons({ data }: { data: ExportData }) {
  function downloadCsv(fileName: string, csv: string) {
    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section
      aria-labelledby="exports-title"
      className="mb-6 border border-border bg-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="exports-title" className="font-medium">
            Exporter les données
          </h2>
          <p className="mt-1 text-sm text-muted">
            Téléchargez un fichier CSV par type de données.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {exports.map((item) => (
            <Button
              key={item.id}
              variant="secondary"
              onClick={() => downloadCsv(item.fileName, item.build(data))}
              aria-label={`Exporter ${item.label} en CSV`}
            >
              <Download size={18} aria-hidden="true" />
              {item.label}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
