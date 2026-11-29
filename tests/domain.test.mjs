import test from 'node:test';
import assert from 'node:assert/strict';
import { severity, summary, validateData, demoData, isOverdue } from '../dist/domain.mjs';
test('matriz cobre as 25 combinações com as faixas documentadas', () => {
  for (let p = 1; p <= 5; p++) for (let i = 1; i <= 5; i++) {
    const s = p * i;
    assert.equal(severity(p, i), s <= 4 ? 'Baixo' : s <= 9 ? 'Moderado' : s <= 16 ? 'Alto' : 'Crítico');
  }
});
test('ações no prazo e concluídas não são vencidas', () => {
  assert.equal(isOverdue({ due: '2026-11-28', done: false }, '2026-11-29'), true);
  assert.equal(isOverdue({ due: '2026-11-29', done: false }, '2026-11-29'), false);
  assert.equal(isOverdue({ due: '2026-11-28', done: true }, '2026-11-29'), false);
});
test('encerrar risco o remove dos indicadores mas mantém obrigação de concluir ações', () => {
  const r = { ...demoData()[0], status: 'Encerrado', actions: [{ id: 'a', title: 'Ação', owner: 'Gestor', due: '2026-01-01', done: false }] };
  assert.deepEqual(summary([r], '2026-11-29'), { active: 0, critical: 0, overdue: 1, monitored: 0 });
});
test('valida dados persistidos e rejeita entradas que quebrariam o painel', () => {
  const valid = demoData(); assert.equal(validateData(valid), true); assert.equal(validateData([]), true);
  assert.equal(validateData(null), false); assert.equal(validateData([valid[0], valid[0]]), false);
  for (const invalid of [{ impact: 8 }, { probability: '3' }, { owner: '  ' }, { category: 'Outra' }, { actions: [null] }]) assert.equal(validateData([{ ...valid[0], ...invalid }]), false);
});
