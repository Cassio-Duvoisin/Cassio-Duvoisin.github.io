import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseLattes } from '../parse-lattes';
import { lattesSchema } from '../../src/content/schema';

const fixture = readFileSync(join(__dirname, 'fixtures', 'sample-lattes.xml'), 'utf-8');

describe('parseLattes', () => {
  const model = parseLattes(fixture);

  it('produces schema-valid output', () => {
    expect(lattesSchema.safeParse(model).success).toBe(true);
  });

  it('extracts identity and contact fields', () => {
    expect(model.fullName).toBe('Fulano de Tal Teste');
    expect(model.citationName).toBe('TESTE, F. T.');
    expect(model.email).toBe('teste@example.com');
    expect(model.lastUpdated).toBe('2024-05-16');
  });

  it('extracts education with correct labels, status and accents', () => {
    const grad = model.education.find((e) => e.degree.pt === 'Graduação');
    expect(grad).toBeDefined();
    expect(grad?.course).toBe('Engenharia Mecatrônica'); // accents preserved
    expect(grad?.institution).toBe('Universidade Federal de Santa Catarina');
    expect(grad?.status.pt).toBe('Em andamento');
    expect(grad?.status.en).toBe('In progress');
    expect(grad?.startYear).toBe('2020');
    expect(grad?.endYear).toBeUndefined(); // empty -> undefined
  });

  it('extracts all languages with normalized proficiency', () => {
    expect(model.languages.map((l) => l.code)).toEqual(['PT', 'EN', 'DE']);
    const en = model.languages.find((l) => l.code === 'EN');
    expect(en?.name.en).toBe('English');
    expect(en?.reading.pt).toBe('Avançado');
    expect(en?.speaking.pt).toBe('Intermediário');
  });

  it('leaves publications empty (curated manually)', () => {
    expect(model.publications).toEqual([]);
  });

  it('SANITIZES: never leaks personal data from the XML', () => {
    const serialized = JSON.stringify(model);
    for (const secret of [
      '99988877766', // CPF
      '1234567', // RG
      'Pai Secreto', // father
      'Mae Secreta', // mother
      'Rua Secreta', // address
      '88000000', // CEP
      '999999999', // phone
      '01012000', // birth date
    ]) {
      expect(serialized).not.toContain(secret);
    }
  });
});

// Local-only: verify the real ISO-8859-1 export decodes without mojibake. Skipped in CI
// (the raw XML is gitignored and absent there).
describe('parseLattes (real export, local only)', () => {
  const dir = 'data/lattes';
  const realXml =
    existsSync(dir) && readdirSync(dir).find((f) => f.toLowerCase().endsWith('.xml'));

  it.skipIf(!realXml)('decodes Latin-1 without mojibake', () => {
    const xml = readFileSync(join(dir, realXml as string), 'latin1');
    const model = parseLattes(xml);
    const serialized = JSON.stringify(model);
    expect(serialized).not.toContain('�'); // replacement char
    expect(model.fullName.length).toBeGreaterThan(0);
  });
});
