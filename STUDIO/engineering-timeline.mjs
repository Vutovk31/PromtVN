/** Read-only progress projection. No I/O, no scheduler, no independent state authority. */
const STATES = new Set(['PLANNED','READY','IN_PROGRESS','BLOCKED','VERIFIED','SKIPPED']);
const TESTS = new Set(['PASS','FAIL','NOT_RUN']);
const validId = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x);
const validTime = x => typeof x === 'string' && !Number.isNaN(Date.parse(x)) && /(?:Z|[+-]\d{2}:\d{2})$/.test(x);
const RECOVERY_STATES = new Set(['OPEN','WAITING_USER','DEFERRED','RESOLVED']);
const CATEGORIES = new Set(['TRANSIENT','ACCESS','CONTRACT','DEPENDENCY','SECURITY','DESIGN','UNKNOWN']);
const validText = x => typeof x === 'string' && x.trim().length > 0 && x.length <= 1000;
function projectRecovery(value, slotState) {
  if (value == null) return null;
  if (typeof value !== 'object' || Array.isArray(value) || !validId(value.blocker_id) ||
      !RECOVERY_STATES.has(value.status) || !CATEGORIES.has(value.category) ||
      !['P0','P1','P2'].includes(value.severity) ||
      !Number.isInteger(value.recovery_attempts) || value.recovery_attempts < 0 || value.recovery_attempts > 2 ||
      !validText(value.resume_condition) ||
      (value.owner_action != null && !validText(value.owner_action)) ||
      (value.next_independent_task != null && !validText(value.next_independent_task))) throw new Error('INVALID_RECOVERY');
  if (value.status !== 'RESOLVED' && slotState !== 'BLOCKED') throw new Error('UNRESOLVED_RECOVERY_REQUIRES_BLOCKED');
  return Object.freeze({blocker_id:value.blocker_id,status:value.status,category:value.category,severity:value.severity,
    recovery_attempts:value.recovery_attempts,resume_condition:value.resume_condition,
    owner_action:value.owner_action ?? null,next_independent_task:value.next_independent_task ?? null});
}
export function projectTimeline(input) {
  if (!input || !validTime(input.observed_at) || !Array.isArray(input.slots) || !input.source || typeof input.source.checkpoint !== 'string') throw new Error('INVALID_TIMELINE_INPUT');
  const seen = new Set();
  const slots = input.slots.map((slot) => {
    if (!slot || !validId(slot.id) || seen.has(slot.id) || !validTime(slot.planned_at) || !STATES.has(slot.state) || !TESTS.has(slot.tests) || !Array.isArray(slot.evidence) || slot.evidence.some(x => typeof x !== 'string' || !/^https:\/\//.test(x))) throw new Error('INVALID_TIMELINE_SLOT');
    seen.add(slot.id);
    if (slot.state === 'VERIFIED' && (slot.tests !== 'PASS' || slot.evidence.length === 0)) throw new Error('UNVERIFIED_COMPLETION');
    const recovery = projectRecovery(slot.recovery, slot.state);
    return Object.freeze({id:slot.id, planned_at:slot.planned_at, specialty:String(slot.specialty || ''), objective:String(slot.objective || ''), state:slot.state, tests:slot.tests, evidence:Object.freeze([...slot.evidence]), blocker:slot.blocker == null ? null : String(slot.blocker), ...(recovery ? {recovery} : {})});
  });
  const payload = Object.freeze({schema:'promptvn.progress.v0.1',project:String(input.project || ''),observed_at:input.observed_at,source:Object.freeze({checkpoint:input.source.checkpoint,revision:typeof input.source.revision==='string'?input.source.revision:'UNKNOWN'}),slots:Object.freeze(slots)});
  const markdown = ['| Время | Специализация | Задача | Статус | Тесты |','|---|---|---|---|---|',...slots.map(s=>`| ${s.planned_at} | ${s.specialty.replaceAll('|','/')} | ${s.objective.replaceAll('|','/')} | ${s.state} | ${s.tests} |`)].join('\n');
  // Keep the original table compatible; append a recovery projection only when supplied.
  const safe = value => String(value ?? '—').replace(/[\\`*_\[\]<>|&]/g, c => '&#'+c.charCodeAt(0)+';').replace(/[\r\n]+/g,' ');
  const recoveryLines = slots.filter(s=>s.recovery).map(s=>{
    const r=s.recovery;
    return '- '+safe(s.id)+' / '+safe(r.blocker_id)+' · '+r.severity+' / '+r.category+' / '+r.status+
      ' · попытки восстановления: '+r.recovery_attempts+'/2 · условие возврата: '+safe(r.resume_condition)+
      ' · решение владельца: '+safe(r.owner_action)+' · независимая задача: '+safe(r.next_independent_task);
  });
  return {json:payload,markdown:markdown+(recoveryLines.length?'\n\nALBR (заявленные данные, не подтверждение выполнения)\n'+recoveryLines.join('\n'):'')};
}
