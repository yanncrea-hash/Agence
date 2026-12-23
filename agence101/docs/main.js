'use strict';

const mobileToggle = document.querySelector('.mobile-toggle');
const nav = document.querySelector('#navigation');
const triggers = [...document.querySelectorAll('.nav-trigger')];
const closeDropdowns = (except = null) => {
  for (const button of triggers) {
    if (button === except) continue;
    button.setAttribute('aria-expanded', 'false');
    document.getElementById(button.getAttribute('aria-controls')).hidden = true;
  }
};
const closeMobile = () => {
  nav.classList.remove('is-open');
  mobileToggle.setAttribute('aria-expanded', 'false');
  closeDropdowns();
};
mobileToggle.addEventListener('click', () => {
  const opening = mobileToggle.getAttribute('aria-expanded') !== 'true';
  if (!opening) return closeMobile();
  mobileToggle.setAttribute('aria-expanded', 'true');
  nav.classList.add('is-open');
});
for (const trigger of triggers) {
  trigger.addEventListener('click', () => {
    const opening = trigger.getAttribute('aria-expanded') !== 'true';
    closeDropdowns(trigger);
    trigger.setAttribute('aria-expanded', String(opening));
    document.getElementById(trigger.getAttribute('aria-controls')).hidden = !opening;
  });
}
document.addEventListener('click', event => {
  if (!event.target.closest('.header')) closeMobile();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    const active = triggers.find(button => button.getAttribute('aria-expanded') === 'true');
    const wasMobileOpen = mobileToggle.getAttribute('aria-expanded') === 'true';
    closeMobile();
    if (wasMobileOpen) mobileToggle.focus();
    else if (active) active.focus();
  }
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMobile));
window.matchMedia('(min-width: 951px)').addEventListener('change', closeMobile);

const filters = [...document.querySelectorAll('.filter')];
const cards = [...document.querySelectorAll('.feature-card')];
for (const filter of filters) {
  filter.addEventListener('click', () => {
    filters.forEach(btn => {
      const current = btn === filter;
      btn.classList.toggle('active', current);
      btn.setAttribute('aria-pressed', String(current));
    });
    let count = 0;
    for (const card of cards) {
      card.hidden = filter.dataset.filter !== 'all' && card.dataset.category !== filter.dataset.filter;
      if (!card.hidden) count++;
    }
    document.getElementById('filter-status').textContent = count + (count > 1 ? ' expertises affichées.' : ' expertise affichée.');
  });
}


const form=document.getElementById('contact-form');
if(form){
  const mapping={'seo':'SEO','publicite':'SEA & Social Ads','creation-web':'Création & refonte web','e-commerce':'E-commerce & CRO','crm-email':'CRM & emailing','analytics':'Data & analytics','automatisation':'IA & automatisation','formation':'Formation & consulting'};
  const selected=new URLSearchParams(location.search).get('besoin');
  if(Object.hasOwn(mapping,selected)) form.elements.interest.value=mapping[selected];
  document.querySelectorAll('[data-interest]').forEach(link=>link.addEventListener('click',()=>{form.elements.interest.value=link.dataset.interest;}));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const status=form.querySelector('.form-status');
    if(location.protocol==='file:'){
      status.dataset.state='error';status.textContent='Aperçu local : aucun envoi effectué. Lancez le serveur Node.js pour tester le formulaire.';return;
    }
    const button=form.querySelector('button[type=submit]');
    button.disabled=true;status.removeAttribute('data-state');status.textContent='Envoi en cours…';
    try{
      const answer=await fetch(form.action,{method:'POST',headers:{'Accept':'application/json'},body:new URLSearchParams(new FormData(form)),signal:AbortSignal.timeout(12000)});
      const result=await answer.json();
      status.dataset.state=answer.ok?'success':'error';
      status.textContent=result.message || 'Impossible de confirmer la transmission.';
      if(result.sent===true)form.reset();
    }catch{status.dataset.state='error';status.textContent='Impossible de confirmer la transmission. Réessayez plus tard.';}
    finally{button.disabled=false;}
  });
}
document.getElementById('year').textContent=new Date().getFullYear();
