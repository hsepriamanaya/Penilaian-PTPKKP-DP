/* Kirim hasil TPKKP ke web Audit Internal SMKP.
   Tambahkan satu baris di app.html, tepat sebelum </body> (paling bawah, setelah skrip utama):
   <script src="ekspor_smkp.js"></script>
   File ini hanya membaca hasil perhitungan yang sudah ada. Tidak mengubah data atau perhitungan TPKKP. */
(function(){
  const r4=x=>Math.round(x*1e4)/1e4;
  function ringkasSMKP(){
    const ents=activeEnt(),ks=ksScores(),R=calc(ents,ks);
    return {format:'smkp-tpkkp',versi:1,dibuat:new Date().toISOString(),
      perusahaan:D.cfg.perusahaan||'',periode:D.cfg.periode||'',cakupan:scopeName(),
      total:r4(R.total),kategori:R.cat,kelengkapan:r4(R.comp),
      indikator:[1,2,3,4].map(i=>({no:i,nama:R.inds[i].name,bobot:r4(R.inds[i].mx),nilai:r4(R.inds[i].cap),persen:r4(R.inds[i].pct),kategori:R.inds[i].cat})),
      parameter:Object.entries(R.params).map(([p,x])=>({kode:p,nama:x.name,item:x.n,bobot:x.w,nilai:r4(x.cap),persen:r4(x.pct),gap:r4(x.gap),kategori:x.cat})),
      entitas:ents.map(e=>{const r=calc([e],ks);return{kode:e.kode,nama:e.nama,peran:e.peran,total:r4(r.total),kategori:r.cat}}),
      aturan:{antarEntitas:D.cfg.agg,skorItem:D.cfg.itemrule}};
  }
  window.ringkasSMKP=ringkasSMKP;
  window.kirimSMKP=async function(mode){
    const j=JSON.stringify(ringkasSMKP(),null,1);
    if(mode==='file'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([j],{type:'application/json'}));a.download='hasil_TPKKP.json';document.body.appendChild(a);a.click();a.remove();return}
    try{await navigator.clipboard.writeText(j);alert('Hasil TPKKP disalin. Tempel di web Audit SMKP, bagian Berita Acara > Penilaian TPKKP.')}
    catch(e){const t=document.getElementById('smkpOut');if(t){t.style.display='block';t.value=j;t.select()}else alert('Gagal menyalin. Gunakan tombol Unduh berkas.')}
  };
  const orig=window.vHasil;
  if(typeof orig!=='function')return;
  window.vHasil=function(){
    orig();
    const v=document.getElementById('v');if(!v)return;
    const c=document.createElement('div');c.className='c';
    c.innerHTML='<h2>Kirim ke Audit SMKP</h2><p class="mu">Hasil di atas (nilai total, tingkat, empat indikator, parameter, dan entitas) dikirim ke web Audit Internal SMKP agar tidak perlu dinilai ulang. Cakupan yang dikirim sesuai cakupan aktif saat ini.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button onclick="kirimSMKP()">Salin hasil</button><button class="s" onclick="kirimSMKP(\'file\')">Unduh berkas</button></div><textarea id="smkpOut" rows="4" style="display:none;width:100%;margin-top:8px"></textarea>';
    v.appendChild(c);
  };
})();
