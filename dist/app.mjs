import { CATEGORIES, STATUSES, severity, tone, summary, demoData, validateData, isOverdue, today } from './domain.mjs';
const $ = selector => document.querySelector(selector);
const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const key = 'ri-risk-intelligence:v1';
let risks = [], view = 'dashboard', search = '', category = '', level = '', status = '', cell = null, detailId = null, deleteId = null, toastTimer;
let storageBlocked = false;
try {
  const saved = localStorage.getItem(key);
  if (saved !== null) { const data = JSON.parse(saved); if (!validateData(data)) throw new Error('invalid'); risks = data; }
  else { risks = demoData(); localStorage.setItem(key, JSON.stringify(risks)); }
} catch { storageBlocked = true; }
function toast(message, error = false) { clearTimeout(toastTimer); $('#toast').hidden = false; $('#toast').className = error ? 'error' : ''; $('#toast').textContent = message; toastTimer = setTimeout(() => { $('#toast').hidden = true; }, error ? 10000 : 4000); }
function commit(next, message) {
  if (storageBlocked) { toast('O armazenamento está indisponível ou contém dados inválidos. Exporte os dados existentes antes de alterar as configurações do navegador.', true); return false; }
  if (!validateData(next)) { toast('Revise os dados informados.', true); return false; }
  try { localStorage.setItem(key, JSON.stringify(next)); } catch { toast('Não foi possível salvar. Verifique o espaço e as permissões do navegador.', true); return false; }
  risks = next; render(); toast(message); return true;
}
const badge = r => `<span class="badge ${tone(severity(r.probability, r.impact))}">${severity(r.probability, r.impact)}</span>`;
const initials = owner => owner.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase();
const dateLabel = date => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${date}T12:00:00`));
const empty = (title, text) => `<div class="empty-state"><strong>${title}</strong>${text}</div>`;
function filtered() { return risks.filter(r => (!search || `${r.title} ${r.owner} ${r.area}`.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))) && (!category || r.category === category) && (!level || severity(r.probability, r.impact) === level) && (!status || r.status === status) && (!cell || r.status !== 'Encerrado' && r.probability === cell[0] && r.impact === cell[1])); }
function statsHTML() {
  const s = summary(risks);
  return `<div class="stats"><div class="stat"><span class="label">Riscos ativos</span><span class="stat-icon" aria-hidden="true">◇</span><strong>${s.active.toString().padStart(2, '0')}</strong><small>Em acompanhamento</small></div><div class="stat critical-stat"><span class="label">Riscos críticos</span><span class="stat-icon" aria-hidden="true">!</span><strong>${s.critical.toString().padStart(2, '0')}</strong><small>Exigem atenção prioritária</small></div><div class="stat overdue-stat"><span class="label">Ações vencidas</span><span class="stat-icon" aria-hidden="true">◷</span><strong>${s.overdue.toString().padStart(2, '0')}</strong><small>Pendentes após o prazo</small></div><div class="stat"><span class="label">Riscos monitorados</span><span class="stat-icon" aria-hidden="true">◎</span><strong>${s.monitored.toString().padStart(2, '0')}</strong><small>Controles em acompanhamento</small></div></div>`;
}
function matrixHTML() {
  const active = risks.filter(r => r.status !== 'Encerrado'); let cells = '';
  for (let p = 5; p >= 1; p--) for (let i = 1; i <= 5; i++) {
    const count = active.filter(r => r.probability === p && r.impact === i).length;
    cells += `<button class="cell ${tone(severity(p, i))} ${count ? '' : 'empty'}" data-cell="${p},${i}" aria-label="Probabilidade ${p}, impacto ${i}, ${severity(p, i)}: ${count} riscos">${count ? `<span class="count">${count}</span>` : '·'}</button>`;
  }
  return `<section class="panel"><div class="panel-head"><div><h2>Matriz de riscos</h2><p>Clique em uma célula para explorar os riscos ativos.</p></div><span class="meta">5 × 5</span></div><div class="matrix-wrap"><div class="matrix-area"><div class="axis-y">PROBABILIDADE</div><div class="y-ticks"><span>5</span><span>4</span><span>3</span><span>2</span><span>1</span></div><div class="matrix">${cells}</div></div><div class="x-ticks"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div><div class="axis-x">IMPACTO</div><div class="legend"><span><i class="low"></i>Baixo</span><span><i class="medium"></i>Moderado</span><span><i class="high"></i>Alto</span><span><i class="critical"></i>Crítico</span></div></div></section>`;
}
function priorityHTML() {
  const priority = risks.filter(r => r.status !== 'Encerrado').sort((a, b) => b.probability * b.impact - a.probability * a.impact).slice(0, 4);
  return `<section class="panel"><div class="panel-head"><div><h2>No radar da gestão</h2><p>Riscos ativos com maior exposição.</p></div><span class="meta">TOP ${priority.length}</span></div><div class="priority-list">${priority.map(r => `<button class="priority-item" data-detail="${esc(r.id)}"><span class="priority-top"><strong>${esc(r.title)}</strong>${badge(r)}</span><small>${esc(r.area)} · ${esc(r.owner)} · ${r.probability * r.impact}/25</small></button>`).join('') || empty('Tudo em dia', 'Nenhum risco ativo no momento.')}</div></section>`;
}
function tableHTML(list) {
  return list.length ? `<div class="table-scroll"><table><thead><tr><th scope="col">Risco / Categoria</th><th scope="col">Responsável</th><th scope="col">Nível</th><th scope="col">Status</th><th scope="col">Exposição</th></tr></thead><tbody>${list.map(r => `<tr><td><button class="risk-title" data-detail="${esc(r.id)}">${esc(r.title)}<small>${esc(r.category)} · ${esc(r.area)}</small></button></td><td><span class="owner"><span class="initials" aria-hidden="true">${esc(initials(r.owner))}</span>${esc(r.owner)}</span></td><td>${badge(r)}</td><td><span class="badge status">${esc(r.status)}</span></td><td>${r.probability * r.impact}<span style="color:#8b9b94"> / 25</span></td></tr>`).join('')}</tbody></table></div>` : empty('Nenhum risco encontrado', 'Adicione um risco ou ajuste os filtros para continuar.');
}
function options(values, selected, first) { return `${first ? `<option value="">${first}</option>` : ''}${values.map(v => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(v)}</option>`).join('')}`; }
function riskPanel(dashboard = false) {
  const list = dashboard ? risks.filter(r => r.status !== 'Encerrado').slice(0, 5) : filtered();
  return `<section class="panel"><div class="panel-head"><div><h2>${dashboard ? 'Registro de riscos' : 'Todos os riscos'}</h2><p>${dashboard ? 'Acompanhe os riscos e seus responsáveis.' : 'Identifique, avalie e acompanhe cada exposição.'}</p></div>${dashboard ? '<button class="text-button" data-view="risks">Ver todos</button>' : `<span class="meta">${list.length} de ${risks.length}</span>`}</div>${dashboard ? '' : `<div class="toolbar"><input id="search" type="search" placeholder="Buscar por risco, área ou responsável" aria-label="Buscar riscos" value="${esc(search)}"><select id="filter-category" aria-label="Filtrar por categoria">${options(CATEGORIES, category, 'Todas as categorias')}</select><select id="filter-level" aria-label="Filtrar por nível">${options(['Baixo', 'Moderado', 'Alto', 'Crítico'], level, 'Todos os níveis')}</select><select id="filter-status" aria-label="Filtrar por status">${options(STATUSES, status, 'Todos os status')}</select></div>`}${tableHTML(list)}<div class="table-foot">${list.length} ${list.length === 1 ? 'risco exibido' : 'riscos exibidos'}${dashboard ? ' · Apenas riscos ativos' : ''}</div></section>`;
}
function actionRows(items) { return items.map(({ r, a }) => `<div class="action-row ${a.done ? 'completed' : ''}"><input type="checkbox" id="check-${esc(a.id)}" data-toggle="${esc(a.id)}" data-risk="${esc(r.id)}" ${a.done ? 'checked' : ''} aria-label="${a.done ? 'Reabrir' : 'Concluir'} ação: ${esc(a.title)}"><label for="check-${esc(a.id)}"><strong>${esc(a.title)}</strong><small>${esc(a.owner)} · ${esc(r.title)}</small></label><span class="date ${isOverdue(a) ? 'overdue' : ''}">${dateLabel(a.due)}<br><span class="badge ${a.done ? 'done' : isOverdue(a) ? 'critical' : 'status'}">${a.done ? 'Concluída' : isOverdue(a) ? 'Vencida' : 'Pendente'}</span></span></div>`).join(''); }
const methodology = `<details class="methodology"><summary>Como os riscos são classificados?</summary><p>Exposição = probabilidade × impacto. Ambos usam escala de 1 a 5. Faixas: baixo (1–4), moderado (5–9), alto (10–16) e crítico (17–25). São faixas iniciais do protótipo; devem ser calibradas à metodologia e ao apetite a risco da empresa. A matriz e os indicadores de riscos consideram apenas riscos não encerrados. Ações pendentes continuam sendo contadas até sua conclusão, inclusive quando o risco é encerrado.</p></details>`;
function render() {
  const titles = { dashboard: ['Visão geral', 'Uma visão clara dos riscos que merecem sua atenção.'], risks: ['Registro de riscos', 'Do primeiro sinal ao acompanhamento dos controles.'], actions: ['Planos de ação', 'Transforme a avaliação de riscos em ações concretas.'] };
  $('#page-title').textContent = titles[view][0]; $('#subtitle').textContent = titles[view][1];
  document.querySelectorAll('nav [data-view]').forEach(b => { const selected = b.dataset.view === view; b.classList.toggle('active', selected); if (selected) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (view === 'dashboard') $('#content').innerHTML = `${statsHTML()}<div class="dashboard-grid">${matrixHTML()}${priorityHTML()}</div>${riskPanel(true)}${methodology}`;
  else if (view === 'risks') $('#content').innerHTML = `${cell ? `<div class="filter-note">Probabilidade ${cell[0]} × impacto ${cell[1]} · Apenas riscos ativos <button id="clear-cell" class="text-button">Limpar seleção</button></div>` : ''}${riskPanel()}${methodology}`;
  else {
    const actions = risks.flatMap(r => r.actions.map(a => ({ r, a }))).sort((x, y) => Number(x.a.done) - Number(y.a.done) || x.a.due.localeCompare(y.a.due));
    $('#content').innerHTML = `${statsHTML()}<section class="panel"><div class="panel-head"><div><h2>Ações de tratamento</h2><p>Abra um risco para adicionar uma ação. Marque a caixa para concluir ou reabrir.</p></div><span class="meta">${actions.length} ações</span></div><div class="action-list">${actionRows(actions) || empty('Nenhuma ação cadastrada', 'Abra um risco no registro e adicione o primeiro plano de ação.')}</div></section>`;
  }
}
function openRisk(id) {
  const r = risks.find(r => r.id === id); const form = $('#risk-form'); form.reset();
  $('#risk-dialog-title').textContent = r ? 'Editar risco' : 'Novo risco';
  for (const [name, value] of Object.entries(r || { id: '', probability: 3, impact: 3 })) if (form.elements.namedItem(name)) form.elements.namedItem(name).value = value;
  updateScore(); $('#risk-dialog').showModal();
}
function updateScore() { const p = Number($('#risk-probability').value), i = Number($('#risk-impact').value); $('#score-preview').innerHTML = `<span>Exposição: <strong>${p * i}/25</strong></span><span class="badge ${tone(severity(p, i))}">${severity(p, i)}</span>`; }
function openDetail(id, focus = true) {
  const r = risks.find(r => r.id === id); if (!r) return; detailId = id;
  $('#detail-content').innerHTML = `<div class="dialog-heading"><div><p class="eyebrow">${esc(r.category)} · ${esc(r.area)}</p><h2 id="detail-title">${esc(r.title)}</h2></div><button class="icon-button" data-close="detail-dialog" aria-label="Fechar">×</button></div>${badge(r)} <span class="badge status">${esc(r.status)}</span><p class="detail-description">${esc(r.description || 'Nenhuma descrição adicionada.')}</p><div class="detail-fields"><div><small>Responsável</small>${esc(r.owner)}</div><div><small>Exposição</small>${r.probability * r.impact}/25</div><div><small>Probabilidade</small>${r.probability}/5</div><div><small>Impacto</small>${r.impact}/5</div></div><div class="detail-actions"><h3>Plano de ação (${r.actions.length})</h3><button class="secondary" data-new-action="${esc(r.id)}">+ Nova ação</button></div>${actionRows(r.actions.map(a => ({ r, a }))) || '<p>Nenhuma ação cadastrada para este risco.</p>'}<div class="detail-buttons"><button class="text-button overdue" data-delete="${esc(r.id)}">Excluir risco</button><button class="primary" data-edit="${esc(r.id)}">Editar risco</button></div>`;
  if (focus) $('#detail-dialog').showModal();
}
$('#risk-category').innerHTML = options(CATEGORIES); $('#risk-status').innerHTML = options(STATUSES);
$('#risk-probability').innerHTML = ['Rara', 'Improvável', 'Possível', 'Provável', 'Quase certa'].map((v, i) => `<option value="${i + 1}">${i + 1} — ${v}</option>`).join('');
$('#risk-impact').innerHTML = ['Insignificante', 'Pequeno', 'Moderado', 'Severo', 'Catastrófico'].map((v, i) => `<option value="${i + 1}">${i + 1} — ${v}</option>`).join('');
$('#risk-probability').addEventListener('change', updateScore); $('#risk-impact').addEventListener('change', updateScore);
$('#new-risk').addEventListener('click', () => openRisk());
document.addEventListener('click', event => {
  const b = event.target.closest('button'); if (!b) return;
  if (b.dataset.close) $(`#${b.dataset.close}`).close();
  if (b.dataset.view) { view = b.dataset.view; search = ''; category = ''; level = ''; status = ''; cell = null; render(); }
  if (b.dataset.detail) openDetail(b.dataset.detail);
  if (b.dataset.cell) { cell = b.dataset.cell.split(',').map(Number); view = 'risks'; search = ''; category = ''; level = ''; status = ''; render(); }
  if (b.id === 'clear-cell') { cell = null; render(); }
  if (b.dataset.edit) { $('#detail-dialog').close(); openRisk(b.dataset.edit); }
  if (b.dataset.delete) { deleteId = b.dataset.delete; $('#confirm-dialog').showModal(); }
  if (b.dataset.newAction) { $('#action-form').reset(); $('#action-form').elements.riskId.value = b.dataset.newAction; $('#action-form').elements.owner.value = risks.find(r => r.id === b.dataset.newAction).owner; $('#action-dialog').showModal(); }
});
$('#content').addEventListener('input', event => {
  if (event.target.id !== 'search') return; search = event.target.value;
  const position = event.target.selectionStart; render(); $('#search').focus(); if (position !== null) $('#search').setSelectionRange(position, position);
});
$('#content').addEventListener('change', event => {
  if (event.target.id === 'filter-category') category = event.target.value;
  else if (event.target.id === 'filter-level') level = event.target.value;
  else if (event.target.id === 'filter-status') status = event.target.value;
  else return;
  const id = event.target.id; render(); $(`#${id}`).focus();
});
document.addEventListener('change', event => {
  const input = event.target; if (!input.dataset.toggle) return;
  const checked = input.checked;
  const next = risks.map(r => r.id === input.dataset.risk ? { ...r, actions: r.actions.map(a => a.id === input.dataset.toggle ? { ...a, done: checked } : a) } : r);
  if (!commit(next, checked ? 'Ação concluída.' : 'Ação reaberta.')) input.checked = !checked;
  else if ($('#detail-dialog').open) { const actionId = input.dataset.toggle; openDetail(detailId, false); document.getElementById(`check-${actionId}`)?.focus(); }
});
$('#risk-form').addEventListener('submit', event => {
  event.preventDefault(); const form = event.currentTarget; const data = Object.fromEntries(new FormData(form));
  const old = risks.find(r => r.id === data.id); const r = { ...data, id: old?.id || crypto.randomUUID(), title: data.title.trim(), area: data.area.trim(), owner: data.owner.trim(), description: data.description.trim(), probability: Number(data.probability), impact: Number(data.impact), actions: old?.actions || [] };
  if (commit(old ? risks.map(x => x.id === old.id ? r : x) : [...risks, r], old ? 'Risco atualizado.' : 'Risco cadastrado.')) $('#risk-dialog').close();
});
$('#action-form').addEventListener('submit', event => {
  event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
  const action = { id: crypto.randomUUID(), title: data.title.trim(), owner: data.owner.trim(), due: data.due, done: false };
  if (commit(risks.map(r => r.id === data.riskId ? { ...r, actions: [...r.actions, action] } : r), 'Ação adicionada.')) { $('#action-dialog').close(); openDetail(data.riskId, false); }
});
$('#confirm-delete').addEventListener('click', () => { if (commit(risks.filter(r => r.id !== deleteId), 'Risco excluído.')) { $('#confirm-dialog').close(); $('#detail-dialog').close(); } });
$('#export').addEventListener('click', () => {
  let data = { version: 1, exportedAt: new Date().toISOString(), risks };
  if (storageBlocked) { try { data = { raw: localStorage.getItem(key) }; } catch { toast('O navegador não permitiu acessar os dados para exportação.', true); return; } }
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = `ri-riscos-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Exportação preparada. Guarde o arquivo como cópia dos dados.');
});
window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return;
  // Avoid overwriting work from another tab: refresh before accepting another change.
  storageBlocked = true;
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  toast('Os dados mudaram em outra aba. Recarregue esta página antes de continuar.', true);
});
render();
if (storageBlocked) toast('Não foi possível carregar o armazenamento local. Os dados não serão sobrescritos. Verifique as permissões ou exporte os dados para recuperação.', true);
