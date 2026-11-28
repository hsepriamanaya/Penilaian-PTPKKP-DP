/* ===== Program peningkatan: paket analisis (ekspor) dan impor rekomendasi (CSV) =====
   Alur: unduh paket analisis -> dianalisis bersama Claude terhadap TSP yang sudah ada -> impor CSV rekomendasi -> tinjau di tabel -> Simpan.
   Baris yang diimpor hanya ditambahkan ke tabel di layar; tersimpan (dan masuk laporan Word) setelah tombol Simpan ditekan. */
const PG_COLS=['parameter','program','item','entitas','pic','tenggat','target_nilai','status'];
function pgEnts(iup){return allEnt().filter(e=>e.kode===iup||(e.peran!=='IUP'&&(!indukList(e).length||indukList(e).includes(iup))))}   // aturan sama dengan cakupan IUP di aplikasi (kontraktor tanpa induk ikut ke semua IUP)
function pgPaket(iup){
  const ents=pgEnts(iup),R=calc(ents,ksScores()),L=(D.lap&&D.lap[iup])||{};
  const par=(r)=>Object.fromEntries(Object.entries(r.params).map(([p,x])=>[p,{nama:x.name,bobot:x.w,jumlah_item:x.n,persen:+x.pct.toFixed(3),capaian:+x.cap.toFixed(4),selisih_ke_bobot:+x.gap.toFixed(4),kategori:x.cat}]));
  return{dibuat:new Date().toISOString().slice(0,10),periode:D.cfg.periode||'',iup,entitas:ents.map(e=>({kode:e.kode,nama:e.nama,peran:e.peran})),
    nilai_total:+R.total.toFixed(4),kategori_total:R.cat,indikator:Object.fromEntries([1,2,3,4].map(i=>[i,{nama:R.inds[i].name,capaian:+R.inds[i].cap.toFixed(4),bobot:R.inds[i].mx,kategori:R.inds[i].cat}])),
    parameter:par(R),
    parameter_per_entitas:Object.fromEntries(ents.filter(e=>e.peran!=='IUP').map(e=>[e.kode,par(calc([e],ksScores()))])),
    item_skor_rendah:MASTER.items.filter(i=>R.items[i.code]&&R.items[i.code].f!=null&&R.items[i.code].f<=3).map(i=>{const x=R.items[i.code];return{kode:i.code,item:i.name,parameter:i.param,skor_akhir:x.f,skor_per_metode:Object.fromEntries(METHODS.filter(m=>x.ms[m]!=null).map(m=>[m,+(+x.ms[m]).toFixed(2)]))}}),
    temuan_per_indikator:L.temuan||{},program_saat_ini:L.program||[],
    catatan:'skor skala 1-5; item_skor_rendah = skor akhir <= 3; selisih_ke_bobot = bobot parameter dikurangi capaian'}}
function pgCsv(t){const rows=[];let r=[],c='',q=false;t=t.replace(/^﻿/,'');
  for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
    else if(ch==='"')q=true;else if(ch===','||ch===';'){r.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(c);rows.push(r);r=[];c=''}else c+=ch}
  if(c||r.length){r.push(c);rows.push(r)}return rows.filter(x=>x.some(v=>v.trim()))}
function progTools(){
  const host=[...document.querySelectorAll('#v .c')].find(c=>c.querySelector('#pg2'));if(!host)return;
  const d=document.createElement('div');d.className='c';
  d.innerHTML=`<h2>Analisis dan impor program peningkatan</h2><div class="mu">Unduh paket analisis (capaian per parameter, item berskor rendah, program saat ini), bahas bersama Claude terhadap TSP yang sudah ada, lalu impor rekomendasinya sebagai CSV. Baris impor masuk ke tabel di bawah untuk Anda tinjau; tekan <b>Simpan</b> agar tersimpan dan ikut ke laporan Word.</div>
  <div class="row" style="margin-top:8px"><button id="pgx">Unduh paket analisis (JSON)</button><button class="s" id="pgt">Unduh templat CSV</button><label class="s" style="cursor:pointer;border:1px solid var(--bd);border-radius:8px;padding:6px 12px">Impor program (CSV)<input type="file" id="pgi" accept=".csv,text/csv" hidden></label><span id="pgm" class="mu"></span></div>`;
  host.insertAdjacentElement('beforebegin',d);
  const nm=LAPIUP+'_'+String(D.cfg.periode||'').replace(/[^A-Za-z0-9]+/g,'_');
  $('#pgx').onclick=()=>dl('paket_analisis_'+nm+'.json',JSON.stringify(pgPaket(LAPIUP),null,1),'application/json');
  $('#pgt').onclick=()=>dl('templat_program_peningkatan.csv','﻿'+PG_COLS.join(',')+'\n2.7,"Contoh: perkuat inspeksi silang antar area","2.7.14, 2.7.15","'+pgEnts(LAPIUP).filter(e=>e.peran!=='IUP').map(e=>e.kode).join(' ')+'","SPV S&C",2027-03-31,0.75,Belum mulai\n','text/csv');
  $('#pgi').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;const rows=pgCsv(await f.text());ev.target.value='';
    const h=rows.shift().map(x=>x.trim().toLowerCase()),ix=k=>h.indexOf(k);
    if(ix('program')<0||ix('parameter')<0){$('#pgm').innerHTML='<span class="er">Kolom "parameter" dan "program" wajib ada (pakai templat).</span>';return}
    const have=new Set([...document.querySelectorAll('#pg2 [data-p=prog]')].map(i=>i.value.trim().toLowerCase())),ent=pgEnts(LAPIUP);let add=0,dup=0,bad=0;
    rows.forEach(r=>{const g=k=>ix(k)<0?'':String(r[ix(k)]||'').trim(),p=g('parameter').replace(/^(\d+\.\d+).*$/,'$1'),pr=g('program');
      if(!pr)return;if(!MASTER.params[p]){bad++;return}if(have.has(pr.toLowerCase())){dup++;return}have.add(pr.toLowerCase());
      const st=['Belum mulai','Berjalan','Selesai'].includes(g('status'))?g('status'):'Belum mulai',tgt=/^\d{4}-\d{2}-\d{2}$/.test(g('tenggat'))?g('tenggat'):'';
      $('#pg2').insertAdjacentHTML('beforeend',progRow({par:p,prog:pr,item:g('item'),ent:g('entitas').replace(/\s+/g,', '),pic:g('pic'),tgt,tn:g('target_nilai'),st},ent));add++});
    document.querySelectorAll('#pg2 [data-px]').forEach(b=>b.onclick=()=>b.closest('tr').remove());
    $('#pgm').innerHTML=`<span class="ok">${add} program ditambahkan ke tabel</span>${dup?`, ${dup} dilewati (sudah ada)`:''}${bad?`, <span class="er">${bad} dilewati (kode parameter tidak dikenal)</span>`:''}. Tinjau lalu tekan Simpan.`}}
