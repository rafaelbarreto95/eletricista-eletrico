/* ============================================================
   LIGHTNING CANVAS — animated energy bolts in hero background
   ============================================================ */
(function(){
  const canvas = document.getElementById('lightning-canvas');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function midpointDisplace(x1, y1, x2, y2, displace, depth, points, branches, rootDepth){
    if (depth <= 0 || displace < 1){
      points.push([x2, y2]);
      return;
    }
    const mx = (x1 + x2) / 2 + (Math.random() - 0.5) * displace;
    const my = (y1 + y2) / 2 + (Math.random() - 0.5) * displace * 0.35;
    midpointDisplace(x1, y1, mx, my, displace / 2, depth - 1, points, branches, rootDepth);
    if (Math.random() < 0.16 && depth < rootDepth - 1){
      const bx = mx + (Math.random() - 0.5) * displace * 3.2;
      const by = my + displace * 1.6 + Math.random() * displace * 2;
      const branchPts = [[mx, my]];
      midpointDisplace(mx, my, bx, by, displace * 0.55, depth - 2, branchPts, [], rootDepth);
      branches.push(branchPts);
    }
    midpointDisplace(mx, my, x2, y2, displace / 2, depth - 1, points, branches, rootDepth);
  }

  let bolts = [];
  function spawnBolt(){
    const x1 = Math.random() * w;
    const y1 = -20;
    const x2 = Math.max(0, Math.min(w, x1 + (Math.random() - 0.5) * w * 0.5));
    const y2 = h * (0.45 + Math.random() * 0.55);
    const points = [[x1, y1]];
    const branches = [];
    const depth = 6;
    midpointDisplace(x1, y1, x2, y2, w * 0.1, depth, points, branches, depth);
    bolts.push({ points, branches, life: 1 });
  }

  function drawPath(points, color, width, alpha, blur){
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.strokeStyle = color;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.lineWidth = width;
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  let lastSpawn = 0;
  function loop(ts){
    ctx.clearRect(0, 0, w, h);

    if (!reduceMotion && bolts.length < 3 && ts - lastSpawn > (500 + Math.random() * 2200)){
      spawnBolt();
      lastSpawn = ts;
    }

    bolts.forEach(b => { b.life -= 0.018; });
    bolts = bolts.filter(b => b.life > 0);

    bolts.forEach(b => {
      const flicker = 0.55 + 0.45 * Math.sin(b.life * 40 + b.points[0][0]);
      const alpha = Math.min(1, b.life * 2.2) * flicker;
      drawPath(b.points, 'rgba(190,230,255,0.9)', 2.4, alpha, 22);
      drawPath(b.points, '#ffffff', 1, alpha * 0.9, 10);
      b.branches.forEach(br => drawPath(br, 'rgba(143,216,255,0.7)', 1.2, alpha * 0.55, 14));
    });

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    if (reduceMotion){
      return; // draw once, no loop
    }
    requestAnimationFrame(loop);
  }

  if (reduceMotion){
    // static faint frame, no continuous animation
    spawnBolt();
    loop(0);
  } else {
    requestAnimationFrame(loop);
  }
})();

/* ============================================================
   NAV: mobile menu, active link, smooth scroll offset
   ============================================================ */
const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobile-menu');
burger.addEventListener('click', () => mobileMenu.classList.toggle('open'));
mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileMenu.classList.remove('open')));

const navLinks = document.querySelectorAll('.nav-links a');
const sections = ['sobre','especializacoes','formacao','depoimentos','contato'].map(id => document.getElementById(id));
const navObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting){
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
    }
  });
}, { rootMargin: '-40% 0px -50% 0px' });
sections.forEach(s => s && navObserver.observe(s));

/* ============================================================
   SCROLL REVEAL
   ============================================================ */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting){
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ============================================================
   STAT COUNTERS
   ============================================================ */
const counters = document.querySelectorAll('.counter');
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting){
      const el = entry.target;
      const target = parseInt(el.dataset.target, 10);
      const duration = 1400;
      const start = performance.now();
      function tick(now){
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.floor(eased * target);
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = target;
      }
      requestAnimationFrame(tick);
      counterObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });
counters.forEach(c => counterObserver.observe(c));

/* ============================================================
   ESPECIALIZAÇÕES — flip cards (built from data)
   ============================================================ */
const specs = [
  { icon:'<path d="M3 12h6l2 8 4-16 2 8h4"/>', title:'Instalações residenciais', tag:'Fiação · Quadros · Tomadas', desc:'Projetos completos de fiação, quadros de distribuição, tomadas, chuveiros e iluminação para casas e apartamentos.', chips:['NBR 5410','Reformas','Novas obras'] },
  { icon:'<rect x="3" y="7" width="18" height="13" rx="1"/><path d="M8 7V4h8v3"/>', title:'Comercial &amp; industrial', tag:'Subestações · Trifásico', desc:'Instalações de média potência para lojas, indústrias e condomínios, incluindo cargas trifásicas e subestações.', chips:['Trifásico','ART','Manutenção'] },
  { icon:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>', title:'Quadros &amp; disjuntores', tag:'Dimensionamento · Proteção', desc:'Dimensionamento e substituição de quadros de distribuição, disjuntores DR e proteção contra surtos.', chips:['DPS','DR','Curva C/D'] },
  { icon:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>', title:'Energia solar', tag:'Fotovoltaico · On-grid', desc:'Projeto, instalação e homologação de sistemas fotovoltaicos on-grid junto à concessionária de energia.', chips:['On-grid','Homologação','Payback'] },
  { icon:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12h8M12 8v8"/>', title:'Automação residencial', tag:'KNX · Zigbee · Smart home', desc:'Iluminação inteligente, climatização e cenas automatizadas integradas ao quadro elétrico da casa.', chips:['KNX','Zigbee','App'] },
  { icon:'<path d="M4 21V9l8-6 8 6v12"/><path d="M9 21v-6h6v6"/>', title:'Padrão de entrada', tag:'Regularização · Concessionária', desc:'Construção e regularização do padrão de entrada de energia junto à concessionária local.', chips:['Regularização','Vistoria','Ligação nova'] },
  { icon:'<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>', title:'Manutenção preventiva', tag:'Laudo NR-10 · Termografia', desc:'Inspeção termográfica, testes de isolamento e emissão de laudo técnico periódico conforme NR-10.', chips:['Termografia','Laudo','NR-10'] },
  { icon:'<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>', title:'Emergência 24h', tag:'Curto-circuito · Queda de energia', desc:'Atendimento urgente para curto-circuito, queda de energia e falhas que colocam a instalação em risco.', chips:['24h','Resposta rápida','Segurança'] },
];

const specGrid = document.getElementById('spec-grid');
specs.forEach((s) => {
  const card = document.createElement('div');
  card.className = 'spec-card';
  card.tabIndex = 0;
  card.innerHTML = `
    <div class="spec-inner">
      <div class="spec-face spec-front">
        <div class="spec-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${s.icon}</svg></div>
        <div>
          <h4>${s.title}</h4>
          <div class="tag">${s.tag}</div>
        </div>
        <div class="spec-hint">Toque para detalhes →</div>
      </div>
      <div class="spec-face spec-back">
        <p>${s.desc}</p>
        <ul>${s.chips.map(c => `<li>${c}</li>`).join('')}</ul>
      </div>
    </div>`;
  card.addEventListener('click', () => card.classList.toggle('flipped'));
  specGrid.appendChild(card);
});

/* ============================================================
   DEPOIMENTOS — carousel
   ============================================================ */
const testimonials = [
  { name:'Marta Alencar', role:'Reforma residencial — Osasco', text:'Trocaram todo o quadro elétrico do apartamento em um dia e explicaram cada etapa. Voltaram semanas depois só para checar se estava tudo certo, sem cobrar nada.' },
  { name:'Ricardo Nunes', role:'Instalação de energia solar — Barueri', text:'Cuidaram de toda a homologação com a concessionária. O projeto de energia solar ficou pronto no prazo combinado e o laudo técnico foi entregue certinho.' },
  { name:'Empresa Vértice Log.', role:'Manutenção industrial — Alphaville', text:'Fazem a manutenção preventiva trimestral do nosso galpão. A inspeção termográfica já evitou dois problemas sérios antes que virassem parada de produção.' },
];

const track = document.getElementById('testi-track');
const dotsWrap = document.getElementById('testi-dots');
let activeTesti = 0;

testimonials.forEach((t, i) => {
  const card = document.createElement('div');
  card.className = 'testi-card' + (i === 0 ? ' active' : '');
  card.innerHTML = `
    <p class="testi-quote">${t.text}</p>
    <div class="testi-author">
      <div class="testi-avatar">${t.name.charAt(0)}</div>
      <div><strong>${t.name}</strong><span>${t.role}</span></div>
    </div>`;
  track.appendChild(card);

  const dot = document.createElement('button');
  dot.className = 'testi-dot' + (i === 0 ? ' active' : '');
  dot.addEventListener('click', () => showTesti(i));
  dotsWrap.appendChild(dot);
});

function showTesti(i){
  const cards = track.querySelectorAll('.testi-card');
  const dots = dotsWrap.querySelectorAll('.testi-dot');
  cards[activeTesti].classList.remove('active');
  dots[activeTesti].classList.remove('active');
  activeTesti = i;
  cards[activeTesti].classList.add('active');
  dots[activeTesti].classList.add('active');
}
setInterval(() => showTesti((activeTesti + 1) % testimonials.length), 6000);

/* ============================================================
   FAQ — accordion
   ============================================================ */
const faqs = [
  { q:'Vocês atendem emergências fora do horário comercial?', a:'Sim. Mantemos plantão 24 horas para curto-circuito, queda de energia e outras situações de risco, todos os dias da semana.' },
  { q:'Como funciona o orçamento?', a:'Você envia os detalhes pelo formulário ou WhatsApp. Para serviços mais simples, respondemos com o valor direto; para projetos maiores, agendamos uma visita técnica gratuita.' },
  { q:'Vocês emitem laudo técnico?', a:'Sim, todo serviço inclui laudo técnico com os testes realizados, conforme NR-10, além de ART quando aplicável ao projeto.' },
  { q:'Atendem instalação de energia solar completa?', a:'Sim, do dimensionamento do sistema até a homologação junto à concessionária, incluindo toda a parte elétrica de conexão.' },
];

const faqList = document.getElementById('faq-list');
faqs.forEach(f => {
  const item = document.createElement('div');
  item.className = 'faq-item';
  item.innerHTML = `
    <button class="faq-q" type="button">
      <span>${f.q}</span>
      <span class="plus"></span>
    </button>
    <div class="faq-a"><p>${f.a}</p></div>`;
  item.querySelector('.faq-q').addEventListener('click', () => item.classList.toggle('open'));
  faqList.appendChild(item);
});

/* ============================================================
   URGENCY RADIO STYLING
   ============================================================ */
document.querySelectorAll('.urgency-opt').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.urgency-opt').forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
    opt.querySelector('input').checked = true;
  });
});

/* ============================================================
   ORÇAMENTO FORM — validation + WhatsApp / e-mail send
   ============================================================ */
const WHATS_NUMBER = '5511912345678';
const CONTACT_EMAIL = 'contato@fulgorenergia.com.br';

const form = document.getElementById('quote-form');
const successBox = document.getElementById('form-success');

function setInvalid(fieldId, invalid){
  const el = document.getElementById(fieldId);
  if (el) el.classList.toggle('invalid', invalid);
}

function validate(){
  const nome = document.getElementById('nome').value.trim();
  const telefone = document.getElementById('telefone').value.trim();
  const servico = document.getElementById('servico').value;
  const descricao = document.getElementById('descricao').value.trim();

  const nomeOk = nome.length > 1;
  const telOk = telefone.replace(/\D/g,'').length >= 10;
  const servOk = servico.length > 0;
  const descOk = descricao.length > 5;

  setInvalid('f-nome', !nomeOk);
  setInvalid('f-telefone', !telOk);
  setInvalid('f-servico', !servOk);
  setInvalid('f-descricao', !descOk);

  return nomeOk && telOk && servOk && descOk;
}

form.addEventListener('submit', function(e){
  e.preventDefault();
  const submitter = e.submitter;
  successBox.classList.remove('show');

  if (!validate()){
    return;
  }

  const nome = document.getElementById('nome').value.trim();
  const telefone = document.getElementById('telefone').value.trim();
  const email = document.getElementById('email').value.trim();
  const servico = document.getElementById('servico').value;
  const urgenciaEl = document.querySelector('input[name="urgencia"]:checked');
  const urgencia = urgenciaEl ? urgenciaEl.value : 'Não informado';
  const endereco = document.getElementById('endereco').value.trim();
  const descricao = document.getElementById('descricao').value.trim();

  const messageLines = [
    'Olá! Gostaria de um orçamento.',
    `Nome: ${nome}`,
    `Telefone: ${telefone}`,
    email ? `E-mail: ${email}` : null,
    `Serviço: ${servico}`,
    `Urgência: ${urgencia}`,
    endereco ? `Local: ${endereco}` : null,
    `Descrição: ${descricao}`,
  ].filter(Boolean);
  const message = messageLines.join('\n');

  if (submitter && submitter.dataset.mail){
    const subject = encodeURIComponent('Solicitação de orçamento — ' + servico);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${encodeURIComponent(message)}`;
  } else {
    const url = `https://wa.me/${WHATS_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener');
  }

  successBox.classList.add('show');
});

document.getElementById('year').textContent = new Date().getFullYear();