(() => {
  const fields = ['title','note','email','phone','address','website'];
  function normalize(data) {
    const result = {};
    for (const id of ['corporate','care']) {
      const group = data?.[id];
      if (!group || fields.some(k => typeof group[k] !== 'string')) throw Error('Choose a valid AIG contact data file.');
      const row = result[id] = Object.fromEntries(fields.map(k=>[k,group[k].trim()]));
      const label = id === 'care' ? 'AIG Care' : 'Corporate';
      if (!row.title) throw Error(label+' needs a heading.');
      if (row.email && !/^[^\s@?&#<>]+@[^\s@?&#<>]+\.[^\s@?&#<>]+$/.test(row.email)) throw Error('Check the '+label+' email address.');
      if (row.phone && (!/^\+?[\d ().-]+$/.test(row.phone)||!/^\d{7,15}$/.test(row.phone.replace(/\D/g,'')))) throw Error('Enter 7–15 digits for the '+label+' phone number.');
      if (row.website) {
        try {
          const u = new URL(row.website);
          if (!['https:','http:'].includes(u.protocol)||u.username||u.password) throw Error();
          row.website=u.href;
        } catch {throw Error('Enter a complete '+label+' website URL starting with https://');}
      }
    }
    return result;
  }
  function render(container,data) {
    const rows=normalize(data);
    container.replaceChildren();
    for (const [key,row] of Object.entries(rows)) {
      const article=document.createElement('article');
      function add(tag,text,href) {
        if (!text) return;
        const el=document.createElement(tag);
        el.textContent=text;
        if (href) {
          el.className='text-link';el.href=href;
          if (href.startsWith('http')) {el.target='_blank';el.rel='noopener noreferrer'}
        }
        article.append(el);
      }
      add('h3',row.title);
      const empty=!row.website&&!row.email&&!row.phone&&!row.address;
      add('p',row.note||(empty?(key==='corporate'?'Corporate email, office address and phone details are to be confirmed.':'Contact details will be available soon.'):''));
      add('p',row.address);
      add('a',row.website.replace(/^https?:\/\//,'').replace(/\/$/,''),row.website);
      add('a',row.email,'mailto:'+row.email);
      add('a',row.phone,'tel:'+row.phone.replace(/[^+\d]/g,''));
      container.append(article);
    }
    return rows;
  }
  window.AIGContactUI={fields,normalize,render};
  const panel=document.querySelector('#contact .contact-panels');
  if (!panel || !window.AIG_CONTACTS) return;
  const {care}=render(panel,window.AIG_CONTACTS);
  document.querySelectorAll('[data-care-link]').forEach(a=>{
    const href=a.dataset.careLink==='email'?(care.email?'mailto:'+care.email:''):care.website;
    if (href) a.href=href; else a.remove();
  });
})();
