// Tests for the age-rating declaration check: the two overrides take Apple's override values, not the content
// descriptors' levels, and each field is still refused a value that is not its own.
//   node --test scripts/age-rating.test.mjs        (or: npm run check:age-rating)
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAttributes } from '../src/commands/ageRating.mjs';

const declare = (ageRating) => resolveAttributes({ rating: '9+', ageRating });

test('ageRatingOverrideV2 takes an override value', () => {
  const { attributes, problem } = declare({ ageRatingOverrideV2: 'NINE_PLUS' });
  assert.equal(problem, undefined);
  assert.equal(attributes.ageRatingOverrideV2, 'NINE_PLUS');
});

test('koreaAgeRatingOverride takes an override value', () => {
  const { attributes, problem } = declare({ koreaAgeRatingOverride: 'FIFTEEN_PLUS' });
  assert.equal(problem, undefined);
  assert.equal(attributes.koreaAgeRatingOverride, 'FIFTEEN_PLUS');
});

test('every value of Apple\'s spec is taken, NONE included', () => {
  for (const v of ['NONE', 'NINE_PLUS', 'THIRTEEN_PLUS', 'SIXTEEN_PLUS', 'EIGHTEEN_PLUS', 'UNRATED']) {
    assert.equal(declare({ ageRatingOverrideV2: v }).problem, undefined, v);
  }
  for (const v of ['NONE', 'ALL', 'TWELVE_PLUS', 'FIFTEEN_PLUS', 'NINETEEN_PLUS']) {
    assert.equal(declare({ koreaAgeRatingOverride: v }).problem, undefined, v);
  }
});

test('a wrong override value is refused, naming the override\'s own values', () => {
  const { problem } = declare({ ageRatingOverrideV2: 'INFREQUENT_OR_MILD' });
  assert.match(problem, /ageRatingOverrideV2 must be one of NONE \/ NINE_PLUS \/ THIRTEEN_PLUS/);
  // SEVENTEEN_PLUS is the deprecated ageRatingOverride's, not V2's.
  assert.match(declare({ ageRatingOverrideV2: 'SEVENTEEN_PLUS' }).problem, /ageRatingOverrideV2 must be one of/);
  assert.match(declare({ koreaAgeRatingOverride: 'NINE_PLUS' }).problem,
    /koreaAgeRatingOverride must be one of NONE \/ ALL \/ TWELVE_PLUS \/ FIFTEEN_PLUS \/ NINETEEN_PLUS/);
});

test('a content descriptor given an override value is still refused', () => {
  const { problem } = declare({ violenceCartoonOrFantasy: 'NINE_PLUS' });
  assert.match(problem, /violenceCartoonOrFantasy must be one of NONE \/ INFREQUENT_OR_MILD \/ FREQUENT_OR_INTENSE/);
  assert.equal(declare({ violenceCartoonOrFantasy: 'INFREQUENT_OR_MILD' }).problem, undefined);
});
