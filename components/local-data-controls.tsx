"use client";

import { useState } from "react";
import { useDocumentSession } from "@/components/document-session-provider";

export default function LocalDataControls() {
  const { clearSavedData, localCacheLoaded } = useDocumentSession();
  const [message, setMessage] = useState("");

  const clearData = () => {
    if (!window.confirm("Apagar deste navegador as sugestões salvas de pacientes, profissionais e outros dados?")) return;
    clearSavedData();
    setMessage("Dados salvos removidos deste navegador.");
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={clearData}
        disabled={!localCacheLoaded}
        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
      >
        Apagar dados salvos deste navegador
      </button>
      {message && <span role="status">{message}</span>}
    </div>
  );
}
