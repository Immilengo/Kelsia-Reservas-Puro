const user = DB.session.get();
if(!user){ location.href='index.html' }

const isAdmin = user.role === 'admin';

// ---------- NAV ----------
const navItems = [
  {id:'recursos', label:'Recursos'},
  {id:'reservar', label:'Nova Reserva'},
  {id:'minhas', label:'Minhas Reservas'},
  {id:'historico', label:'Histórico'},
];
const adminNav = [
  {id:'gerir', label:'Gerir Recursos'},
  {id:'admin-reservas', label:'Todas as Reservas'},
  {id:'usuarios', label:'Usuários'},
];

const nav = document.getElementById('mainNav');
const items = isAdmin ? [...navItems, ...adminNav] : navItems;
items.forEach(it=>{
  const b=document.createElement('button');
  b.textContent=it.label; b.dataset.view=it.id;
  b.addEventListener('click',()=>showView(it.id));
  nav.appendChild(b);
});

document.getElementById('userName').textContent = user.name;
const roleBadge = document.getElementById('userRole');
roleBadge.textContent = isAdmin ? 'Admin' : 'Usuário';
if(isAdmin) roleBadge.classList.add('admin');

document.getElementById('logoutBtn').addEventListener('click',()=>{
  DB.session.logout(); location.href='index.html';
});
document.getElementById('menuToggle').addEventListener('click',()=>{
  nav.classList.toggle('open');
});

// esconder tudo admin se não é
if(!isAdmin){
  document.querySelectorAll('.admin-only').forEach(el=>el.remove());
}

function showView(id){
  document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));
  const el = document.getElementById('view-'+id);
  if(el){ el.classList.remove('hidden') }
  document.querySelectorAll('.nav button').forEach(b=>{
    b.classList.toggle('active', b.dataset.view===id);
  });
  nav.classList.remove('open');
  render(id);
}

// ---------- TOAST ----------
const toast = document.getElementById('toast');
function showToast(msg, type=''){
  toast.textContent = msg;
  toast.className = 'toast show ' + type;
  setTimeout(()=>toast.className='toast', 3000);
}

// ---------- NOTIFICAÇÕES ----------
function renderNotifs(){
  const bar = document.getElementById('notifBar');
  const list = DB.notifs.forUser(user.id).filter(n=>!n.read);
  if(!list.length){ bar.classList.remove('show'); bar.innerHTML=''; return }
  bar.classList.add('show');
  bar.innerHTML = list.map(n=>`<div class="n">🔔 ${n.msg}</div>`).join('')
    + `<div class="n"><button class="btn-ghost" style="padding:4px 10px;font-size:12px" onclick="markNotifsRead()">Marcar como lidas</button></div>`;
}
window.markNotifsRead = ()=>{ DB.notifs.markRead(user.id); renderNotifs() };

// ---------- RENDER ----------
function render(view){
  if(view==='recursos') renderRecursos();
  if(view==='reservar') renderReservarForm();
  if(view==='minhas') renderMinhas();
  if(view==='historico') renderHistorico();
  if(view==='gerir') renderGerir();
  if(view==='admin-reservas') renderAllReservas();
  if(view==='usuarios') renderUsers();
}

function renderRecursos(){
  const filter = document.getElementById('filterType').value;
  const cont = document.getElementById('resourceList');
  let recursos = DB.recursos.all();
  if(filter) recursos = recursos.filter(r=>r.tipo===filter);
  if(!recursos.length){ cont.innerHTML='<p style="color:var(--muted)">Nenhum recurso disponível.</p>'; return }
  cont.innerHTML = recursos.map(r=>`
    <div class="card">
      <div class="tipo">${r.tipo}</div>
      <h3>${r.nome}</h3>
      <p>${r.desc||'—'}</p>
      <div class="actions">
        <button class="btn-primary" style="margin:0;padding:8px 14px;font-size:13px" onclick="reservarRecurso(${r.id})">Reservar</button>
      </div>
    </div>
  `).join('');
}
document.getElementById('filterType').addEventListener('change',renderRecursos);

window.reservarRecurso = (id)=>{
  showView('reservar');
  setTimeout(()=>{ document.getElementById('resRecurso').value = id }, 50);
};

function renderReservarForm(){
  const sel = document.getElementById('resRecurso');
  sel.innerHTML = DB.recursos.all().map(r=>`<option value="${r.id}">${r.nome} (${r.tipo})</option>`).join('');
  document.getElementById('resData').min = new Date().toISOString().split('T')[0];
}

document.getElementById('checkBtn').addEventListener('click',()=>{
  const d = getReservaData();
  if(!validateReserva(d)) return;
  const conflict = DB.reservas.hasConflict(d.recursoId,d.data,d.inicio,d.fim);
  const msg = document.getElementById('reservaMsg');
  if(conflict){ msg.className='msg err'; msg.textContent='❌ Indisponível: já existe reserva neste horário.' }
  else { msg.className='msg ok'; msg.textContent='✅ Disponível! Pode confirmar a reserva.' }
});

document.getElementById('reservaForm').addEventListener('submit',e=>{
  e.preventDefault();
  const d = getReservaData();
  const msg = document.getElementById('reservaMsg');
  if(!validateReserva(d,msg)) return;
  if(DB.reservas.hasConflict(d.recursoId,d.data,d.inicio,d.fim)){
    msg.className='msg err'; msg.textContent='❌ Conflito de horário. Escolha outro horário.'; return;
  }
  d.userId = user.id;
  d.userName = user.name;
  const rec = DB.recursos.byId(d.recursoId);
  d.recursoNome = rec.nome;
  DB.reservas.add(d);
  DB.notifs.push(user.id, `Reserva confirmada: ${rec.nome} em ${d.data} das ${d.inicio} às ${d.fim}`);
  // notificar admins
  DB.users.all().filter(u=>u.role==='admin' && u.id!==user.id).forEach(a=>{
    DB.notifs.push(a.id, `Nova reserva de ${user.name}: ${rec.nome} (${d.data})`);
  });
  showToast('Reserva confirmada!','ok');
  document.getElementById('reservaForm').reset();
  msg.className='msg';
  renderNotifs();
  showView('minhas');
});

function getReservaData(){
  return {
    recursoId: parseInt(document.getElementById('resRecurso').value),
    data: document.getElementById('resData').value,
    inicio: document.getElementById('resInicio').value,
    fim: document.getElementById('resFim').value,
    motivo: document.getElementById('resMotivo').value.trim()
  };
}
function validateReserva(d, msgEl){
  const m = msgEl || document.getElementById('reservaMsg');
  if(!d.recursoId || !d.data || !d.inicio || !d.fim){
    m.className='msg err'; m.textContent='Preencha todos os campos'; return false;
  }
  if(d.fim <= d.inicio){
    m.className='msg err'; m.textContent='Hora fim deve ser maior que hora início'; return false;
  }
  const today = new Date().toISOString().split('T')[0];
  if(d.data < today){
    m.className='msg err'; m.textContent='Data não pode ser no passado'; return false;
  }
  return true;
}

function reservaCard(r, showUser=false){
  const now = new Date();
  const dt = new Date(r.data+'T'+r.fim);
  const past = dt < now;
  let statusClass = r.status==='cancelada'?'cancelada':(past?'passada':'ativa');
  let statusText = r.status==='cancelada'?'Cancelada':(past?'Passada':'Ativa');
  const itemClass = r.status==='cancelada'?'cancelled':(past?'past':'');
  return `<div class="item ${itemClass}">
    <div class="item-info">
      <strong>${r.recursoNome}</strong>
      <small>📅 ${r.data} • 🕐 ${r.inicio} - ${r.fim}</small>
      ${r.motivo?`<small>📝 ${r.motivo}</small>`:''}
      ${showUser?`<small>👤 ${r.userName}</small>`:''}
    </div>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <span class="status ${statusClass}">${statusText}</span>
      ${(!past && r.status==='ativa')?`<button class="btn-danger" onclick="cancelarReserva(${r.id})">Cancelar</button>`:''}
      ${isAdmin?`<button class="btn-danger" onclick="removerReserva(${r.id})">Excluir</button>`:''}
    </div>
  </div>`;
}

function renderMinhas(){
  const cont = document.getElementById('minhasReservas');
  const now = new Date();
  const list = DB.reservas.byUser(user.id).filter(r=>{
    const dt = new Date(r.data+'T'+r.fim);
    return r.status==='ativa' && dt >= now;
  }).sort((a,b)=>a.data.localeCompare(b.data));
  if(!list.length){ cont.innerHTML='<p style="color:var(--muted)">Você não tem reservas ativas.</p>'; return }
  cont.innerHTML = list.map(r=>reservaCard(r)).join('');
}

function renderHistorico(){
  const cont = document.getElementById('historicoList');
  const list = (isAdmin ? DB.reservas.all() : DB.reservas.byUser(user.id))
    .sort((a,b)=>b.createdAt-a.createdAt);
  if(!list.length){ cont.innerHTML='<p style="color:var(--muted)">Sem histórico.</p>'; return }
  cont.innerHTML = list.map(r=>reservaCard(r, isAdmin)).join('');
}

window.cancelarReserva = (id)=>{
  if(!confirm('Cancelar esta reserva?')) return;
  DB.reservas.cancel(id);
  const r = DB.reservas.all().find(x=>x.id==id);
  DB.notifs.push(r.userId, `Reserva cancelada: ${r.recursoNome} (${r.data})`);
  showToast('Reserva cancelada','ok');
  renderNotifs();
  render(currentView());
};
window.removerReserva = (id)=>{
  if(!confirm('Excluir permanentemente?')) return;
  DB.reservas.remove(id);
  showToast('Reserva excluída','ok');
  render(currentView());
};

function currentView(){
  const active = document.querySelector('.nav button.active');
  return active ? active.dataset.view : 'recursos';
}

// ---------- ADMIN ----------
if(isAdmin){
  const recForm = document.getElementById('recursoForm');
  const cancelRec = document.getElementById('cancelRec');

  recForm.addEventListener('submit', e=>{
    e.preventDefault();
    const id = document.getElementById('recursoId').value;
    const data = {
      nome: document.getElementById('recNome').value.trim(),
      tipo: document.getElementById('recTipo').value,
      desc: document.getElementById('recDesc').value.trim()
    };
    if(id){ DB.recursos.update(id,data); showToast('Recurso atualizado','ok') }
    else { DB.recursos.add(data); showToast('Recurso adicionado','ok') }
    recForm.reset();
    document.getElementById('recursoId').value='';
    cancelRec.classList.add('hidden');
    renderGerir();
  });
  cancelRec.addEventListener('click',()=>{
    recForm.reset();
    document.getElementById('recursoId').value='';
    cancelRec.classList.add('hidden');
  });

  window.editRecurso = (id)=>{
    const r = DB.recursos.byId(id);
    document.getElementById('recursoId').value = r.id;
    document.getElementById('recNome').value = r.nome;
    document.getElementById('recTipo').value = r.tipo;
    document.getElementById('recDesc').value = r.desc||'';
    cancelRec.classList.remove('hidden');
    window.scrollTo({top:0,behavior:'smooth'});
  };
  window.delRecurso = (id)=>{
    if(!confirm('Excluir este recurso? Todas as reservas relacionadas serão removidas.')) return;
    DB.recursos.remove(id);
    showToast('Recurso removido','ok');
    renderGerir();
  };
}

function renderGerir(){
  const cont = document.getElementById('adminRecursos');
  const list = DB.recursos.all();
  cont.innerHTML = list.map(r=>`
    <div class="item">
      <div class="item-info">
        <strong>${r.nome}</strong>
        <small>Tipo: ${r.tipo} • ${r.desc||'sem descrição'}</small>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn-ghost" onclick="editRecurso(${r.id})">Editar</button>
        <button class="btn-danger" onclick="delRecurso(${r.id})">Excluir</button>
      </div>
    </div>
  `).join('');
}

function renderAllReservas(){
  const cont = document.getElementById('allReservas');
  const list = DB.reservas.all().sort((a,b)=>b.createdAt-a.createdAt);
  if(!list.length){ cont.innerHTML='<p style="color:var(--muted)">Nenhuma reserva.</p>'; return }
  cont.innerHTML = list.map(r=>reservaCard(r,true)).join('');
}

function renderUsers(){
  const cont = document.getElementById('usersList');
  cont.innerHTML = DB.users.all().map(u=>`
    <div class="item">
      <div class="item-info">
        <strong>${u.name}</strong>
        <small>📧 ${u.email}</small>
        <small>Reservas: ${DB.reservas.byUser(u.id).length}</small>
      </div>
      <span class="badge ${u.role==='admin'?'admin':''}">${u.role}</span>
    </div>
  `).join('');
}

// ---------- INIT ----------
renderNotifs();
showView('recursos');
