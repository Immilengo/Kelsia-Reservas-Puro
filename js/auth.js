// Se já está logado, redirecionar
if(DB.session.get()){ location.href='dashboard.html' }

const tabs = document.querySelectorAll('.tab');
const forms = { login: document.getElementById('loginForm'), register: document.getElementById('registerForm') };
const msg = document.getElementById('authMsg');

tabs.forEach(t=>t.addEventListener('click',()=>{
  tabs.forEach(x=>x.classList.remove('active'));
  t.classList.add('active');
  Object.values(forms).forEach(f=>f.classList.remove('active'));
  forms[t.dataset.tab].classList.add('active');
  msg.className='msg';
}));

function showMsg(text, ok){
  msg.textContent = text;
  msg.className = 'msg ' + (ok ? 'ok' : 'err');
}

// Bloquear números no campo nome
const regName = document.getElementById('regName');
regName.addEventListener('input', e=>{
  e.target.value = e.target.value.replace(/[0-9]/g,'');
});
regName.addEventListener('keypress', e=>{
  if(/[0-9]/.test(e.key)) e.preventDefault();
});

function validarSenha(s){
  if(s.length < 6) return 'A senha deve ter no mínimo 6 caracteres';
  if(!/[A-Z]/.test(s)) return 'A senha deve conter ao menos uma letra maiúscula';
  if(!/[a-z]/.test(s)) return 'A senha deve conter ao menos uma letra minúscula';
  if(!/[0-9]/.test(s)) return 'A senha deve conter ao menos um número';
  return null;
}

forms.login.addEventListener('submit', e=>{
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pass = document.getElementById('loginPassword').value;
  const u = DB.users.find(email);
  if(!u || u.password !== pass){ showMsg('Email ou senha inválidos',false); return }
  DB.session.login(u);
  showMsg('Login efetuado! Redirecionando...',true);
  setTimeout(()=>location.href='dashboard.html', 500);
});

forms.register.addEventListener('submit', e=>{
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const password = document.getElementById('regPassword').value;
  const password2 = document.getElementById('regPassword2').value;

  if(!name){ showMsg('Informe o nome',false); return }
  if(/[0-9]/.test(name)){ showMsg('O nome não pode conter números',false); return }
  const erroSenha = validarSenha(password);
  if(erroSenha){ showMsg(erroSenha,false); return }
  if(password !== password2){ showMsg('As senhas não coincidem',false); return }
  if(DB.users.find(email)){ showMsg('Email já cadastrado',false); return }

  const u = DB.users.add({name,email,password,role:'user'});
  DB.session.login(u);
  showMsg('Conta criada com sucesso!',true);
  setTimeout(()=>location.href='dashboard.html', 500);
});
