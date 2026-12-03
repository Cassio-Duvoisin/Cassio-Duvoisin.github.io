/**
 * Build-time parser: Lattes XML -> sanitized lattes.json.
 *
 * PRIVACY: the raw Lattes XML contains personal data (CPF, RG, address, phone, parents).
 * This parser works by ALLOWLIST — it copies only the professional fields mapped in
 * docs/lattes-mapping.md and never the whole record. The raw XML is gitignored; only the
 * sanitized JSON emitted here is committed/published. Run locally when the CV changes.
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import { lattesSchema } from '../src/content/schema';
import type { Lattes, LocalizedString } from '../src/content/types';

const LATTES_DIR = 'data/lattes';
const OUTPUT = 'src/content/generated/lattes.json';

const DEGREE_LABELS: Record<string, LocalizedString> = {
  GRADUACAO: { pt: 'Graduação', en: 'Undergraduate' },
  'ENSINO-MEDIO-SEGUNDO-GRAU': { pt: 'Ensino Médio', en: 'High School' },
  ESPECIALIZACAO: { pt: 'Especialização', en: 'Specialization' },
  MESTRADO: { pt: 'Mestrado', en: "Master's" },
  'MESTRADO-PROFISSIONALIZANTE': { pt: 'Mestrado Profissional', en: 'Professional Master' },
  DOUTORADO: { pt: 'Doutorado', en: 'PhD' },
  'POS-DOUTORADO': { pt: 'Pós-Doutorado', en: 'Postdoctorate' },
  'TECNICO-PROFISSIONALIZANTE': { pt: 'Técnico', en: 'Technical' },
};

const STATUS_LABELS: Record<string, LocalizedString> = {
  EM_ANDAMENTO: { pt: 'Em andamento', en: 'In progress' },
  CONCLUIDO: { pt: 'Concluído', en: 'Completed' },
  INCOMPLETO: { pt: 'Incompleto', en: 'Incomplete' },
  TRANCADO: { pt: 'Trancado', en: 'On hold' },
};

const PROFICIENCY_LABELS: Record<string, LocalizedString> = {
  BEM: { pt: 'Avançado', en: 'Advanced' },
  RAZOAVELMENTE: { pt: 'Intermediário', en: 'Intermediate' },
  POUCO: { pt: 'Básico', en: 'Basic' },
};

const LANGUAGE_NAMES_EN: Record<string, string> = {
  PT: 'Portuguese',
  EN: 'English',
  DE: 'German',
  ES: 'Spanish',
  FR: 'French',
  IT: 'Italian',
  JA: 'Japanese',
};

/** Normalize empty strings to undefined. */
function clean(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Lattes stores single/multiple children inconsistently; normalize to an array. */
function toArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

/** DDMMYYYY -> YYYY-MM-DD. */
function lattesDateToIso(value: string | undefined): string | undefined {
  if (!value || value.length !== 8) return undefined;
  const dd = value.slice(0, 2);
  const mm = value.slice(2, 4);
  const yyyy = value.slice(4, 8);
  return `${yyyy}-${mm}-${dd}`;
}

function labelWithFallback(map: Record<string, LocalizedString>, key: string | undefined) {
  if (key && map[key]) return map[key];
  const text = key ?? '';
  return { pt: text, en: text };
}

/** Parse a decoded Lattes XML string into the sanitized, schema-valid model. */
export function parseLattes(xml: string): Lattes {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    trimValues: true,
  });
  const doc = parser.parse(xml);
  const root = doc['CURRICULO-VITAE'] ?? {};
  const dados = root['DADOS-GERAIS'] ?? {};

  const email =
    clean(dados['ENDERECO']?.['ENDERECO-PROFISSIONAL']?.['E-MAIL']) ??
    clean(dados['ENDERECO']?.['ENDERECO-RESIDENCIAL']?.['E-MAIL']);

  // --- Education (allowlisted fields only) ---
  const formacao = dados['FORMACAO-ACADEMICA-TITULACAO'] ?? {};
  const education: Lattes['education'] = [];
  for (const [element, label] of Object.entries(DEGREE_LABELS)) {
    for (const entry of toArray<Record<string, string>>(formacao[element])) {
      education.push({
        degree: label,
        course: clean(entry['NOME-CURSO']),
        institution: clean(entry['NOME-INSTITUICAO']) ?? '—',
        status: labelWithFallback(STATUS_LABELS, clean(entry['STATUS-DO-CURSO'])),
        startYear: clean(entry['ANO-DE-INICIO']),
        endYear: clean(entry['ANO-DE-CONCLUSAO']),
      });
    }
  }
  // Most recent first (higher SEQUENCIA-FORMACAO ~ later stage), then by start year.
  education.sort((a, b) => Number(b.startYear ?? 0) - Number(a.startYear ?? 0));

  // --- Languages ---
  const languages: Lattes['languages'] = toArray<Record<string, string>>(
    dados['IDIOMAS']?.['IDIOMA'],
  ).map((idioma) => {
    const code = clean(idioma['IDIOMA']) ?? '';
    const ptName = clean(idioma['DESCRICAO-DO-IDIOMA']) ?? code;
    return {
      code,
      name: { pt: ptName, en: LANGUAGE_NAMES_EN[code] ?? ptName },
      reading: labelWithFallback(PROFICIENCY_LABELS, clean(idioma['PROFICIENCIA-DE-LEITURA'])),
      speaking: labelWithFallback(PROFICIENCY_LABELS, clean(idioma['PROFICIENCIA-DE-FALA'])),
      writing: labelWithFallback(PROFICIENCY_LABELS, clean(idioma['PROFICIENCIA-DE-ESCRITA'])),
    };
  });

  const model: Lattes = {
    fullName: clean(dados['NOME-COMPLETO']) ?? '—',
    citationName: clean(dados['NOME-EM-CITACOES-BIBLIOGRAFICAS']) ?? '—',
    email,
    orcid: clean(dados['ORCID-ID']),
    lastUpdated: lattesDateToIso(clean(root['DATA-ATUALIZACAO'])),
    education,
    languages,
    // Production sections are parsed as empty here; publications are curated manually.
    publications: [],
  };

  // Validate against the shared contract; throws on any mismatch.
  return lattesSchema.parse(model);
}

function findXmlFile(): string {
  if (!existsSync(LATTES_DIR)) {
    throw new Error(`Lattes directory not found: ${LATTES_DIR}`);
  }
  const xml = readdirSync(LATTES_DIR).find((f) => f.toLowerCase().endsWith('.xml'));
  if (!xml) {
    throw new Error(
      `No .xml file found in ${LATTES_DIR}. Export your CV from the Lattes platform.`,
    );
  }
  return join(LATTES_DIR, xml);
}

function main() {
  const file = findXmlFile();
  // Lattes exports are ISO-8859-1 (Latin-1); decode accordingly, emit UTF-8 JSON.
  const xml = readFileSync(file, 'latin1');
  const model = parseLattes(xml);

  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(model, null, 2) + '\n', 'utf-8');

  console.log(`✓ Parsed ${file}`);
  console.log(`  ${model.education.length} education entries, ${model.languages.length} languages`);
  console.log(`✓ Wrote ${OUTPUT} (sanitized — no personal data)`);
}

// Run only when executed directly (not when imported by tests).
const isDirectRun =
  process.argv[1] &&
  fileURLToPath(pathToFileURL(process.argv[1]).href) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main();
}
