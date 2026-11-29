export const CATEGORIES = ['Estratégico', 'Operacional', 'Financeiro', 'Compliance', 'Tecnologia', 'Pessoas'];
export const STATUSES = ['Identificado', 'Em tratamento', 'Monitorado', 'Encerrado'];
export function severity(probability, impact) {
  const score = probability * impact;
  return score >= 17 ? 'Crítico' : score >= 10 ? 'Alto' : score >= 5 ? 'Moderado' : 'Baixo';
}
export const tone = level => ({ 'Crítico': 'critical', 'Alto': 'high', 'Moderado': 'medium', 'Baixo': 'low' })[level];
export const today = () => new Date().toLocaleDateString('en-CA');
export function isOverdue(action, date = today()) { return !action.done && action.due < date; }
export function validateRisk(risk) {
  if (!risk || typeof risk !== 'object' || !['id', 'title', 'description', 'owner', 'area'].every(k => typeof risk[k] === 'string' && risk[k].length <= 4000)) return false;
  if (!risk.id || !risk.title.trim() || !risk.owner.trim() || !risk.area.trim()) return false;
  if (!CATEGORIES.includes(risk.category) || !STATUSES.includes(risk.status)) return false;
  if (![risk.probability, risk.impact].every(v => Number.isInteger(v) && v >= 1 && v <= 5)) return false;
  return Array.isArray(risk.actions) && risk.actions.every(a => a && ['id', 'title', 'owner', 'due'].every(k => typeof a[k] === 'string') && a.id && a.title.trim() && a.owner.trim() && /^\d{4}-\d{2}-\d{2}$/.test(a.due) && !Number.isNaN(Date.parse(a.due)) && typeof a.done === 'boolean');
}
export function validateData(data) { return Array.isArray(data) && data.every(validateRisk) && new Set(data.map(r => r.id)).size === data.length; }
export function summary(risks, date = today()) {
  const active = risks.filter(r => r.status !== 'Encerrado');
  return { active: active.length, critical: active.filter(r => severity(r.probability, r.impact) === 'Crítico').length, overdue: risks.flatMap(r => r.actions).filter(a => isOverdue(a, date)).length, monitored: active.filter(r => r.status === 'Monitorado').length };
}
export function demoData() {
  const due = delta => { const d = new Date(); d.setDate(d.getDate() + delta); return d.toLocaleDateString('en-CA'); };
  return [
    { id: 'demo-1', title: 'Indisponibilidade dos sistemas essenciais', description: 'Falha nos serviços de infraestrutura pode interromper a operação e o atendimento aos clientes.', category: 'Tecnologia', area: 'Tecnologia', owner: 'Marina Costa', probability: 4, impact: 5, status: 'Em tratamento', actions: [{ id: 'a1', title: 'Executar teste de recuperação de desastres', owner: 'Marina Costa', due: due(-3), done: false }] },
    { id: 'demo-2', title: 'Dependência de fornecedor único', description: 'Concentração de insumos em um único parceiro, com exposição a atrasos e interrupções.', category: 'Operacional', area: 'Suprimentos', owner: 'Rafael Lima', probability: 3, impact: 4, status: 'Em tratamento', actions: [{ id: 'a2', title: 'Homologar fornecedor alternativo', owner: 'Rafael Lima', due: due(7), done: false }] },
    { id: 'demo-3', title: 'Não conformidade com proteção de dados', description: 'Processos de tratamento de dados pessoais sem revisão periódica dos controles.', category: 'Compliance', area: 'Jurídico', owner: 'Ana Ribeiro', probability: 3, impact: 5, status: 'Identificado', actions: [] },
    { id: 'demo-4', title: 'Oscilação do fluxo de caixa', description: 'Atrasos nos recebíveis podem comprometer o cumprimento de obrigações de curto prazo.', category: 'Financeiro', area: 'Finanças', owner: 'Pedro Santos', probability: 3, impact: 3, status: 'Monitorado', actions: [{ id: 'a3', title: 'Revisar projeção de caixa de 90 dias', owner: 'Pedro Santos', due: due(2), done: false }] },
    { id: 'demo-5', title: 'Perda de profissionais em funções críticas', description: 'Saída de especialistas sem plano de sucessão ou documentação dos processos.', category: 'Pessoas', area: 'Pessoas', owner: 'Julia Martins', probability: 2, impact: 4, status: 'Monitorado', actions: [] },
    { id: 'demo-6', title: 'Falhas no inventário de materiais', description: 'Divergências entre registros e estoque físico.', category: 'Operacional', area: 'Operações', owner: 'Lucas Alves', probability: 2, impact: 2, status: 'Monitorado', actions: [] }
  ];
}
