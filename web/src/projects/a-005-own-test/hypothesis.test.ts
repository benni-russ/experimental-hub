import { describe, expect, it } from 'vitest';
import { EXAMPLE_HYPOTHESIS, HYPOTHESIS_HINTS, checkHypothesis, words } from './hypothesis';

describe('words', () => {
  it('trennt an allem außer Buchstaben und Ziffern, klein geschrieben, Umlaute bleiben', () => {
    expect(words('Größere  Bilder, schärfer & näher!')).toEqual(['größere', 'bilder', 'schärfer', 'näher']);
    expect(words('   ')).toEqual([]);
  });
});

describe('checkHypothesis', () => {
  it('das Beispiel aus dem Shop ist vollständig', () => {
    expect(checkHypothesis(EXAMPLE_HYPOTHESIS)).toEqual([]);
  });

  it('fehlender Grund und fehlende Messgröße', () => {
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, because: '' })).toEqual(['missing-because']);
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, measure: '  ' })).toEqual(['missing-measure']);
    // Nur Füllzeichen oder ganz kurze Wörter zählen nicht als Inhalt.
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, because: '… ?', measure: 'x' })).toEqual(['missing-because', 'missing-measure']);
  });

  it('leeres Mittelfeld: Es fehlt die Vermutung', () => {
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, believe: '' })).toEqual(['missing-believe']);
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, believe: ' … ' })).toEqual(['missing-believe']);
  });

  it('„und“, „sowie“, „außerdem“ als eigenes Wort deuten auf zwei Änderungen', () => {
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, believe: 'größere Bilder und ein neuer Preis mehr Käufe bringen' })).toEqual(['two-changes']);
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, believe: 'größere Bilder sowie kürzere Texte helfen' })).toEqual(['two-changes']);
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, believe: 'Bilder helfen, außerdem der Preis' })).toEqual(['two-changes']);
    // „Kunden“ enthält „und“, ist aber kein eigenes Wort.
    expect(checkHypothesis({ ...EXAMPLE_HYPOTHESIS, believe: 'größere Bilder mehr Kunden zum Kauf bringen' })).toEqual([]);
  });

  it('feste Reihenfolge: Grund, Vermutung, Messgröße, zwei Änderungen', () => {
    expect(checkHypothesis({ because: '', believe: 'A und B', measure: '' })).toEqual(['missing-because', 'missing-measure', 'two-changes']);
    expect(checkHypothesis({ because: '', believe: '', measure: '' })).toEqual(['missing-because', 'missing-believe', 'missing-measure']);
  });

  it('jeder Befund hat einen Prüfhinweis', () => {
    expect(Object.keys(HYPOTHESIS_HINTS).sort()).toEqual(['missing-because', 'missing-believe', 'missing-measure', 'two-changes']);
  });
});
