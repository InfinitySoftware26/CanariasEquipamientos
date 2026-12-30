"use client";

import { Download } from "lucide-react";

import { useReportDownload } from "@/hooks/reports/useReportDownload";
import { downloadRouteSheetPdf } from "@/services/reports/reports.service";

interface Props {
  routeSheetId: string;
}

export function RouteSheetPdfDownload({ routeSheetId }: Props) {
  const { download, loading, error } = useReportDownload();

  return (
    <div>
      <button
        type="button"
        onClick={() =>
          download(() => downloadRouteSheetPdf(routeSheetId))
        }
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Download size={17} />
        {loading ? "Generando PDF..." : "Descargar PDF"}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
