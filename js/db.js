// Banco de dados simples usando localStorage
const DB = {
  _key(k){ return 'reservaja_'+k },
  get(k, def){
    const v = localStorage.getItem(this._key(k));
    return v ? JSON.parse(v) : def;
  },
  set(k, v){ localStorage.setItem(this._key(k), JSON.stringify(v)) },

  init(){
    if(!this.get('users')){
      this.set('users', [
        {id:1,name:'Administrador',email:'admin@demo.com',password:'Admin123',role:'admin'},
        {id:2,name:'João Silva',email:'user@demo.com',password:'User1234',role:'user'}
      ]);
    }
    if(!this.get('recursos')){
      this.set('recursos', [
        {id:1,nome:'Sala 1',tipo:'sala',desc:'Capacidade 20 pessoas'},
        {id:2,nome:'Sala 2',tipo:'sala',desc:'Capacidade 30 pessoas'},
        {id:3,nome:'Sala 3',tipo:'sala',desc:'Sala de reuniões, 10 lugares'},
        {id:4,nome:'Sala 4',tipo:'sala',desc:'Laboratório de informática'},
        {id:5,nome:'Sala 5',tipo:'sala',desc:'Auditório, 80 pessoas'},
        {id:6,nome:'Computador Portátil Dell',tipo:'equipamento',desc:'Notebook i7 16GB'},
        {id:7,nome:'Projector Epson',tipo:'equipamento',desc:'Full HD 3500 lumens'},
        {id:8,nome:'Câmara de Vídeo',tipo:'equipamento',desc:'4K com tripé'},
        {id:9,nome:'Microfone sem fio',tipo:'equipamento',desc:'Kit com 2 microfones'},
        {id:10,nome:'Tela de Projeção',tipo:'equipamento',desc:'Retrátil 100 polegadas'}
      ]);
    }
    if(!this.get('reservas')) this.set('reservas', []);
    if(!this.get('notifs')) this.set('notifs', {});
  },

  users:{
    all(){ return DB.get('users',[]) },
    add(u){ const a=DB.get('users',[]); u.id=Date.now(); a.push(u); DB.set('users',a); return u },
    find(email){ return DB.get('users',[]).find(u=>u.email===email) },
    byId(id){ return DB.get('users',[]).find(u=>u.id===id) }
  },
  recursos:{
    all(){ return DB.get('recursos',[]) },
    add(r){ const a=DB.get('recursos',[]); r.id=Date.now(); a.push(r); DB.set('recursos',a); return r },
    update(id,data){
      const a=DB.get('recursos',[]);
      const i=a.findIndex(x=>x.id==id);
      if(i>=0){ a[i]={...a[i],...data}; DB.set('recursos',a) }
    },
    remove(id){
      DB.set('recursos', DB.get('recursos',[]).filter(x=>x.id!=id));
      DB.set('reservas', DB.get('reservas',[]).filter(x=>x.recursoId!=id));
    },
    byId(id){ return DB.get('recursos',[]).find(r=>r.id==id) }
  },
  reservas:{
    all(){ return DB.get('reservas',[]) },
    add(r){ const a=DB.get('reservas',[]); r.id=Date.now(); r.status='ativa'; r.createdAt=Date.now(); a.push(r); DB.set('reservas',a); return r },
    cancel(id){
      const a=DB.get('reservas',[]);
      const i=a.findIndex(x=>x.id==id);
      if(i>=0){ a[i].status='cancelada'; DB.set('reservas',a) }
    },
    remove(id){ DB.set('reservas', DB.get('reservas',[]).filter(x=>x.id!=id)) },
    byUser(uid){ return DB.get('reservas',[]).filter(r=>r.userId==uid) },
    // conflito: mesmo recurso, mesma data, horários sobrepostos, não cancelada
    hasConflict(recursoId, data, inicio, fim, ignoreId){
      return DB.get('reservas',[]).some(r=>
        r.recursoId==recursoId && r.data===data && r.status==='ativa' &&
        r.id!=ignoreId &&
        !(fim<=r.inicio || inicio>=r.fim)
      );
    }
  },
  session:{
    login(u){ sessionStorage.setItem('reservaja_session', JSON.stringify(u)) },
    get(){ const v=sessionStorage.getItem('reservaja_session'); return v?JSON.parse(v):null },
    logout(){ sessionStorage.removeItem('reservaja_session') }
  },
  notifs:{
    push(userId, msg){
      const all=DB.get('notifs',{});
      if(!all[userId]) all[userId]=[];
      all[userId].push({msg,ts:Date.now(),read:false});
      DB.set('notifs',all);
    },
    forUser(userId){ return (DB.get('notifs',{})[userId]||[]) },
    markRead(userId){
      const all=DB.get('notifs',{});
      if(all[userId]){ all[userId].forEach(n=>n.read=true); DB.set('notifs',all) }
    }
  }
};
DB.init();
