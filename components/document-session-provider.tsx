"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

export type SharedDocumentData = {
  paciente: string;
  nascimento: string;
  numeroProntuario: string;
  cns: string;
  cpf: string;
  sexo: string;
  nomeMae: string;
  telefone: string;
  enderecoPaciente: string;
  ruaPaciente: string;
  numeroEnderecoPaciente: string;
  complementoEnderecoPaciente: string;
  bairroPaciente: string;
  distritoPaciente: string;
  municipioResidencia: string;
  codigoIbge: string;
  uf: string;
  cep: string;
  profissional: string;
  crm: string;
  cidadeEstado: string;
  documentoSolicitanteTipo: string;
  documentoSolicitanteNumero: string;
};

const emptySharedData: SharedDocumentData = {
  paciente: "",
  nascimento: "",
  numeroProntuario: "",
  cns: "",
  cpf: "",
  sexo: "",
  nomeMae: "",
  telefone: "",
  enderecoPaciente: "",
  ruaPaciente: "",
  numeroEnderecoPaciente: "",
  complementoEnderecoPaciente: "",
  bairroPaciente: "",
  distritoPaciente: "",
  municipioResidencia: "",
  codigoIbge: "",
  uf: "",
  cep: "",
  profissional: "",
  crm: "",
  cidadeEstado: "",
  documentoSolicitanteTipo: "",
  documentoSolicitanteNumero: "",
};

export type ProfessionalSuggestion = {
  nome: string;
  crm: string;
  cidadeEstado: string;
  documentoTipo: string;
  documentoNumero: string;
};
export type InstitutionSuggestion = { nome: string; cnes: string; endereco: string };
export type SavedValue = { field: string; value: string; detail: string };
export type SavedPatient = { nome: string; data: Partial<SharedDocumentData> };

const patientFieldKeys = [
  "paciente",
  "nascimento",
  "numeroProntuario",
  "cns",
  "cpf",
  "sexo",
  "nomeMae",
  "telefone",
  "enderecoPaciente",
  "ruaPaciente",
  "numeroEnderecoPaciente",
  "complementoEnderecoPaciente",
  "bairroPaciente",
  "distritoPaciente",
  "municipioResidencia",
  "codigoIbge",
  "uf",
  "cep",
] as const satisfies readonly (keyof SharedDocumentData)[];

type DocumentSessionContextValue = {
  sharedData: SharedDocumentData;
  professionals: ProfessionalSuggestion[];
  institutions: InstitutionSuggestion[];
  savedValues: SavedValue[];
  patients: SavedPatient[];
  localCacheLoaded: boolean;
  updateSharedData: (values: Partial<SharedDocumentData>) => void;
  rememberInstitution: (institution: InstitutionSuggestion) => void;
  clearSharedData: () => void;
  clearSavedData: () => void;
  rememberValues: (entries: SavedValue[]) => void;
  rememberCurrentPatient: () => void;
  applyPatient: (patient: SavedPatient) => void;
};

const DocumentSessionContext = createContext<DocumentSessionContextValue | null>(null);
const localCacheKey = "domeulop2.saved-data.v1";

type LocalSavedData = {
  professionals: ProfessionalSuggestion[];
  institutions: InstitutionSuggestion[];
  savedValues: SavedValue[];
  patients: SavedPatient[];
};

function normalize(value: string) {
  return value.trim().toLocaleLowerCase("pt-BR");
}

function isCompleteCnes(value: string) {
  return /^\d{7}$/.test(value.trim());
}

function patientEntryKey(data: Partial<SharedDocumentData>) {
  const identifier = (data.cns ?? "").replace(/\D/g, "").length === 15
    ? (data.cns ?? "").replace(/\D/g, "")
    : data.nascimento ?? "";
  return identifier ? `${normalize(data.paciente ?? "")}|${identifier}` : "";
}

function pickPatientData(source: SharedDocumentData) {
  const data: Partial<SharedDocumentData> = {};
  for (const key of patientFieldKeys) {
    if (source[key]) data[key] = source[key].slice(0, 300);
  }
  return data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readLocalSavedData(): LocalSavedData | null {
  try {
    const stored = window.localStorage.getItem(localCacheKey);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    if (!isRecord(parsed)) return null;

    return {
      professionals: Array.isArray(parsed.professionals)
        ? parsed.professionals.filter((item): item is ProfessionalSuggestion =>
          isRecord(item) &&
          typeof item.nome === "string" &&
          typeof item.crm === "string" &&
          typeof item.cidadeEstado === "string" &&
          typeof item.documentoTipo === "string" &&
          typeof item.documentoNumero === "string",
        ).slice(0, 500).map((item) => ({
          nome: item.nome.slice(0, 200),
          crm: item.crm.slice(0, 80),
          cidadeEstado: item.cidadeEstado.slice(0, 200),
          documentoTipo: item.documentoTipo.slice(0, 40),
          documentoNumero: item.documentoNumero.slice(0, 80),
        }))
        : [],
      institutions: Array.isArray(parsed.institutions)
        ? parsed.institutions.filter((item): item is InstitutionSuggestion =>
          isRecord(item) &&
          typeof item.nome === "string" &&
          typeof item.cnes === "string" &&
          typeof item.endereco === "string",
        ).slice(0, 500).map((item) => ({
          nome: item.nome.slice(0, 200),
          cnes: item.cnes.slice(0, 7),
          endereco: item.endereco.slice(0, 500),
        }))
        : [],
      savedValues: Array.isArray(parsed.savedValues)
        ? parsed.savedValues.filter((item): item is SavedValue =>
          isRecord(item) &&
          typeof item.field === "string" &&
          typeof item.value === "string" &&
          typeof item.detail === "string",
        ).slice(0, 1500).map((item) => ({
          field: item.field.slice(0, 100),
          value: item.value.slice(0, 500),
          detail: item.detail.slice(0, 2000),
        }))
        : [],
      patients: Array.isArray(parsed.patients)
        ? parsed.patients.flatMap((item): SavedPatient[] => {
          if (!isRecord(item) || typeof item.nome !== "string" || !isRecord(item.data)) return [];
          const data: Partial<SharedDocumentData> = {};
          for (const key of patientFieldKeys) {
            if (typeof item.data[key] === "string") data[key] = (item.data[key] as string).slice(0, 300);
          }
          return [{ nome: item.nome.slice(0, 200), data }];
        }).slice(0, 500)
        : [],
    };
  } catch {
    return null;
  }
}

export function DocumentSessionProvider({ children }: { children: ReactNode }) {
  const [sharedData, setSharedData] = useState<SharedDocumentData>(emptySharedData);
  const sharedDataRef = useRef(sharedData);
  const [professionals, setProfessionals] = useState<ProfessionalSuggestion[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionSuggestion[]>([]);
  const institutionsRef = useRef<InstitutionSuggestion[]>([]);
  const [savedValues, setSavedValues] = useState<SavedValue[]>([]);
  const [patients, setPatients] = useState<SavedPatient[]>([]);
  const patientsRef = useRef<SavedPatient[]>([]);
  const [localCacheLoaded, setLocalCacheLoaded] = useState(false);
  const cacheHydrationTimer = useRef<number | null>(null);

  useEffect(() => {
    const cachedData = readLocalSavedData();
    cacheHydrationTimer.current = window.setTimeout(() => {
      if (cachedData) {
        setProfessionals(cachedData.professionals);
        setInstitutions(cachedData.institutions);
        institutionsRef.current = cachedData.institutions;
        setSavedValues(cachedData.savedValues);
        setPatients(cachedData.patients);
        patientsRef.current = cachedData.patients;
      }
      setLocalCacheLoaded(true);
    }, 0);
    return () => {
      if (cacheHydrationTimer.current !== null) window.clearTimeout(cacheHydrationTimer.current);
    };
  }, []);

  useEffect(() => {
    sharedDataRef.current = sharedData;
  }, [sharedData]);

  useEffect(() => {
    patientsRef.current = patients;
  }, [patients]);

  useEffect(() => {
    if (!localCacheLoaded) return;
    try {
      window.localStorage.setItem(localCacheKey, JSON.stringify({
        professionals: professionals.slice(-500),
        institutions: institutions.slice(-500),
        savedValues: savedValues.slice(-1500),
        patients: patients.slice(-500).map((patient) => ({
          nome: patient.nome.slice(0, 200),
          data: patient.data,
        })),
      }));
    } catch {
      // Browser storage may be unavailable or full.
    }
  }, [institutions, localCacheLoaded, patients, professionals, savedValues]);

  const rememberInstitution = useCallback((institution: InstitutionSuggestion) => {
    const nome = institution.nome.trim();
    const cnes = institution.cnes.trim();
    if (!nome || !isCompleteCnes(cnes)) return;

    const entry = {
      nome: nome.slice(0, 200),
      cnes,
      endereco: institution.endereco.trim(),
    };
    institutionsRef.current = [
      ...institutionsRef.current.filter((item) => item.cnes !== cnes),
      entry,
    ];
    setInstitutions(institutionsRef.current);
  }, []);

  const updateSharedData = useCallback((values: Partial<SharedDocumentData>) => {
    let nextSharedData = { ...sharedDataRef.current, ...values };
    const hasFullAddress = Object.prototype.hasOwnProperty.call(values, "enderecoPaciente");
    const hasAddressPart = [
      "ruaPaciente",
      "numeroEnderecoPaciente",
      "complementoEnderecoPaciente",
      "bairroPaciente",
      "distritoPaciente",
    ].some((key) => Object.prototype.hasOwnProperty.call(values, key));
    if (hasFullAddress) {
      nextSharedData = {
        ...nextSharedData,
        ruaPaciente: values.enderecoPaciente ?? "",
        numeroEnderecoPaciente: "",
        complementoEnderecoPaciente: "",
        bairroPaciente: "",
        distritoPaciente: "",
      };
    } else if (hasAddressPart) {
      nextSharedData.enderecoPaciente = [
        nextSharedData.ruaPaciente,
        nextSharedData.numeroEnderecoPaciente,
        nextSharedData.complementoEnderecoPaciente,
        nextSharedData.bairroPaciente,
        nextSharedData.distritoPaciente,
      ].filter(Boolean).join(", ");
    }
    sharedDataRef.current = nextSharedData;
    setSharedData(nextSharedData);

    const professionalName = nextSharedData.profissional.trim();
    const professionalCrm = nextSharedData.crm.trim();
    if (professionalName && professionalCrm) {
      const entry: ProfessionalSuggestion = {
        nome: professionalName,
        crm: professionalCrm,
        cidadeEstado: nextSharedData.cidadeEstado.trim(),
        documentoTipo: nextSharedData.documentoSolicitanteTipo,
        documentoNumero: nextSharedData.documentoSolicitanteNumero.trim(),
      };
      setProfessionals((previous) => [
        ...previous.filter((item) => normalize(item.nome) !== normalize(entry.nome)),
        entry,
      ]);
    }
  }, []);

  const clearSharedData = useCallback(() => {
    sharedDataRef.current = emptySharedData;
    setSharedData(emptySharedData);
  }, []);

  const clearSavedData = useCallback(() => {
    setProfessionals([]);
    setInstitutions([]);
    institutionsRef.current = [];
    setSavedValues([]);
    setPatients([]);
    patientsRef.current = [];
    if (cacheHydrationTimer.current !== null) window.clearTimeout(cacheHydrationTimer.current);
    setLocalCacheLoaded(true);
    try {
      window.localStorage.removeItem(localCacheKey);
    } catch {
      // Browser storage may be unavailable.
    }
  }, []);

  const rememberValues = useCallback((entries: SavedValue[]) => {
    const accepted: SavedValue[] = [];
    for (const entry of entries) {
      const value = entry.value.trim().slice(0, 500);
      if (value.length < 2) continue;
      accepted.push({ field: entry.field, value, detail: entry.detail.slice(0, 2000) });
    }
    if (!accepted.length) return;

    setSavedValues((previous) => {
      let next = previous;
      for (const entry of accepted) {
        const existing = next.find((item) => item.field === entry.field && normalize(item.value) === normalize(entry.value));
        if (existing && existing.detail === entry.detail && existing.value === entry.value) continue;
        next = [
          ...next.filter((item) => item !== existing),
          { ...entry, detail: entry.detail || existing?.detail || "" },
        ];
      }
      return next;
    });
  }, []);

  const rememberCurrentPatient = useCallback(() => {
    const current = sharedDataRef.current;
    const nome = current.paciente.trim();
    const data = pickPatientData(current);
    const entryKey = patientEntryKey(data);
    if (nome.length < 3 || !entryKey) return;
    const entry: SavedPatient = { nome, data };
    const signature = JSON.stringify(entry);
    const unchanged = patientsRef.current.some(
      (item) => patientEntryKey(item.data) === entryKey && JSON.stringify(item) === signature,
    );
    if (unchanged) return;
    setPatients((previous) => [
      ...previous.filter((item) => patientEntryKey(item.data) !== entryKey),
      entry,
    ]);
  }, []);

  const applyPatient = useCallback((patient: SavedPatient) => {
    const values: Partial<SharedDocumentData> = {};
    for (const key of patientFieldKeys) values[key] = patient.data[key] ?? "";
    const hasAddressParts = [
      values.ruaPaciente,
      values.numeroEnderecoPaciente,
      values.complementoEnderecoPaciente,
      values.bairroPaciente,
      values.distritoPaciente,
    ].some(Boolean);
    // O endereço completo só entra quando não há partes separadas.
    if (hasAddressParts) delete values.enderecoPaciente;
    updateSharedData(values);
  }, [updateSharedData]);

  const value = useMemo(() => ({
    sharedData,
    professionals,
    institutions,
    savedValues,
    patients,
    localCacheLoaded,
    updateSharedData,
    rememberInstitution,
    clearSharedData,
    clearSavedData,
    rememberValues,
    rememberCurrentPatient,
    applyPatient,
  }), [
    sharedData,
    professionals,
    institutions,
    savedValues,
    patients,
    localCacheLoaded,
    updateSharedData,
    rememberInstitution,
    clearSharedData,
    clearSavedData,
    rememberValues,
    rememberCurrentPatient,
    applyPatient,
  ]);

  return <DocumentSessionContext.Provider value={value}>{children}</DocumentSessionContext.Provider>;
}

export function useDocumentSession() {
  const context = useContext(DocumentSessionContext);
  if (!context) {
    throw new Error("useDocumentSession deve ser usado dentro de DocumentSessionProvider.");
  }
  return context;
}
