/** Read-only progress projection. No I/O, no scheduler, no independent state authority. */
const STATES = new Set(['PLANNED','READY','IN_PROGRESS','BLOCKED','VERIFIED','SKIPPED']);
const TESTS = new Set(['PASS','FAIL','NOT_RUN']);
const validId = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x);
const validTime = x => typeof x === 'string' && !Number.isNaN(Date.parse(x)) && /(?:Z|[+-]\d{2}:\d{2})$/.test(x);
export function projectTimeline(input) {
  if (!input || !validTime(input.observed_at) || !Array.isArray(input.slots) || !input.source || typeof input.source.checkpoint !== 'string') throw new Error('INVALID_TIMELINE_INPUT');
  const seen = new Set();
  const slots = input.slots.map((slot) => {
    if (!slot || !validId(slot.id) || seen.has(slot.id) || !validTime(slot.planned_at) || !STATES.has(slot.state) || !TESTS.has(slot.tests) || !Array.isArray(slot.evidence) || slot.evidence.some(x => typeof x !== 'string' || !/^https:\/\//.test(x))) throw new Error('INVALID_TIMELINE_SLOT');
    seen.add(slot.id);
    if (slot.state === 'VERIFIED' && (slot.tests !== 'PASS' || slot.evidence.length === 0)) throw new Error('UNVERIFIED_COMPLETION');
    return Object.freeze({id:slot.id, planned_at:slot.planned_at, specialty:String(slot.specialty || ''), objective:String(slot.objective || ''), state:slot.state, tests:slot.tests, evidence:Object.freeze([...slot.evidence]), blocker:slot.blocker == null ? null : String(slot.blocker)});
  });
  const payload = Object.freeze({schema:'promptvn.progress.v0.1',project:String(input.project || ''),observed_at:input.observed_at,source:Object.freeze({checkpoint:input.source.checkpoint,revision:typeof input.source.revision==='string'?input.source.revision:'UNKNOWN'}),slots:Object.freeze(slots)});
  const markdown = ['| Время | Специализация | Задача | Статус | Тесты |','|---|---|---|---|---|',...slots.map(s=>`| ${s.planned_at} | ${s.specialty.replaceAll('|','/')} | ${s.objective.replaceAll('|','/')} | ${s.state} | ${s.tests} |`)].join('\n');
  return {json:payload,markdown};
}
