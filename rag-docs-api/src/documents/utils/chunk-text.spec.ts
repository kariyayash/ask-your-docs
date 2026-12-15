import { chunkText } from './chunk-text';

describe('chunkText', () => {
  it('returns an empty array for blank input', () => {
    expect(chunkText('   \n  ')).toEqual([]);
  });

  it('splits text into overlapping chunks', () => {
    const text = 'abcdefghij'; // 10 chars
    const chunks = chunkText(text, 4, 1); // step = 3: abcd, defg, ghij
    expect(chunks).toEqual(['abcd', 'defg', 'ghij']);
  });

  it('returns a single chunk when text is shorter than chunkSize', () => {
    expect(chunkText('Hello RAG', 500, 100)).toEqual(['Hello RAG']);
  });

  it('throws when chunkSize <= 0 or overlap >= chunkSize', () => {
    expect(() => chunkText('hello', 0, 0)).toThrow();
    expect(() => chunkText('hello', 100, 100)).toThrow();
    expect(() => chunkText('hello', 100, -1)).toThrow();
  });
});
