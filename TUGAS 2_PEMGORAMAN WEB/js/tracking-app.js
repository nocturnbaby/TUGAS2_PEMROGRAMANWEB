new Vue({
  el:'#app',
  data(){
    const src = window.DATA_BAHAN_AJAR || {};
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem('sitta_stok_data')); } catch(e){ stored = null; }
    const stok = stored && Array.isArray(stored.stok) ? stored.stok : (src.stok || []);
    const tracking = stored && stored.tracking ? stored.tracking : (src.tracking || {});
    return {
      pengirimanList: src.pengirimanList || [],
      paket: src.paket || [],
      stok: stok,
      tracking: Object.assign({}, tracking),
      form: {
        nim: '',
        nama: '',
        ekspedisi: '',
        paket: '',
        tanggalKirim: new Date().toISOString().slice(0,10),
        total: 0
      },
      expanded: {}, // toggle detail view
    };
  },
  computed: {
    selectedPaket(){
      return this.paket.find(p=>p.kode === this.form.paket) || null;
    },
    trackingKeys(){
      // sort keys desc by key string
      return Object.keys(this.tracking).sort().reverse();
    },
    trackingSorted(){
      // return object preserving keys in the sorted order (helper for template)
      const obj = {};
      this.trackingKeys.forEach(k => { obj[k] = this.tracking[k]; });
      return obj;
    }
  },
  methods:{
    formatCurrency(v){
      if (typeof v !== 'number') v = Number(v) || 0;
      return 'Rp ' + v.toLocaleString('id-ID');
    },
    nextDO(){
      // find max sequence for current year
      const year = new Date().getFullYear();
      const prefix = `DO${year}-`;
      const keys = Object.keys(this.tracking).filter(k=>k.startsWith(prefix));
      const seqs = keys.map(k => parseInt(k.split('-')[1],10) || 0);
      const max = seqs.length? Math.max(...seqs) : 0;
      const next = (max + 1).toString().padStart(4,'0'); // 4 digits to match example DO2025-0001
      return `${prefix}${next}`;
    },
    addDO(){
      // basic validation
      if (!this.form.nim || !this.form.nama || !this.form.ekspedisi || !this.form.paket) {
        alert('Isi semua field yang wajib');
        return;
      }
      const nomor = this.nextDO();
      const paketObj = this.paket.find(p=>p.kode===this.form.paket);
      const total = paketObj ? paketObj.harga : Number(this.form.total) || 0;
      // create DO entry
      this.tracking[nomor] = {
        nim: this.form.nim,
        nama: this.form.nama,
        status: 'Dalam Perjalanan',
        ekspedisi: this.form.ekspedisi,
        tanggalKirim: this.form.tanggalKirim,
        paket: this.form.paket,
        total: total,
        perjalanan: [
          { waktu: new Date().toISOString().slice(0,19).replace('T',' '), keterangan: 'DO Dibuat' }
        ]
      };
      this.persist();
      alert('DO ditambahkan: ' + nomor);
      this.resetForm();
    },
    resetForm(){
      this.form = {
        nim: '',
        nama: '',
        ekspedisi: '',
        paket: '',
        tanggalKirim: new Date().toISOString().slice(0,10),
        total: 0
      };
    },
    toggleDetail(nomor){
      this.$set(this.expanded, nomor, !this.expanded[nomor]);
    },
    persist(){
      try {
        const payload = { stok: this.stok, tracking: this.tracking };
        localStorage.setItem('sitta_stok_data', JSON.stringify(payload));
      } catch(e){}
    }
  },
  watch: {
    // watcher 1: when paket selection changes, update total harga otomatis
    'form.paket'(val){
      const p = this.paket.find(x=>x.kode===val);
      if (p) this.form.total = p.harga;
      else this.form.total = 0;
    },
    // watcher 2: persist tracking when changed
    tracking: {
      handler(){ this.persist(); },
      deep:true
    }
  }
});
