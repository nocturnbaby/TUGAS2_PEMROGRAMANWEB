// stok-app.js
new Vue({
  el: '#app',
  data() {
    // initial data from included dataBahanAjar.js (window.DATA_BAHAN_AJAR)
    const src = window.DATA_BAHAN_AJAR || {};
    // load from localStorage if exists (optional feature), else use dummy
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem('sitta_stok_data')); } catch(e){ stored = null; }
    const stok = stored && Array.isArray(stored.stok) ? stored.stok : (src.stok || []);
    const tracking = stored && stored.tracking ? stored.tracking : (src.tracking || {});
    return {
      upbjjList: src.upbjjList || [],
      kategoriList: src.kategoriList || [],
      pengirimanList: src.pengirimanList || [],
      paket: src.paket || [],
      stok: stok.slice(),   // array of objects
      tracking: tracking,
      // UI filters
      filters: {
        upbjj: '',
        kategori: '',
        special: ''
      },
      sortBy: 'judul',
      sortDir: 'asc',
      // form for add/edit
      form: {
        kode: '',
        judul: '',
        kategori: '',
        upbjj: '',
        lokasiRak: '',
        harga: 0,
        qty: 0,
        safety: 0,
        catatanHTML: ''
      },
      editingIndex: null
    };
  },
  computed: {
    kategoriOptions() {
      // dependent options: if upbjj filter selected, show only categories present in that UBJJ
      if (!this.filters.upbjj) return this.kategoriList.slice();
      const set = new Set(this.stok.filter(s => s.upbjj === this.filters.upbjj).map(s=>s.kategori));
      return Array.from(set);
    },
    filteredAndSorted() {
      // filter
      let list = this.stok.slice();
      if (this.filters.upbjj) {
        list = list.filter(i => i.upbjj === this.filters.upbjj);
      }
      if (this.filters.kategori) {
        list = list.filter(i => i.kategori === this.filters.kategori);
      }
      if (this.filters.special === 'below') {
        list = list.filter(i => i.qty < i.safety);
      } else if (this.filters.special === 'zero') {
        list = list.filter(i => i.qty === 0);
      }

      // sort
      const key = this.sortBy;
      list.sort((a,b) => {
        let A = a[key], B = b[key];
        if (typeof A === 'string') A = A.toLowerCase();
        if (typeof B === 'string') B = B.toLowerCase();
        if (A < B) return this.sortDir === 'asc' ? -1 : 1;
        if (A > B) return this.sortDir === 'asc' ? 1 : -1;
        return 0;
      });
      return list;
    }
  },
  methods: {
    statusText(item){
      if (item.qty === 0) return 'Kosong';
      if (item.qty < item.safety) return 'Menipis';
      return 'Aman';
    },
    statusEmoji(item){
      if (item.qty === 0) return '❌';
      if (item.qty < item.safety) return '⚠️';
      return '✅';
    },
    statusClass(item){
      if (item.qty === 0) return 'empty';
      if (item.qty < item.safety) return 'warn';
      return 'safe';
    },
    openEdit(index){
      this.editingIndex = index;
      const it = this.stok[index];
      // clone into form
      this.form = Object.assign({}, it);
    },
    resetForm(){
      this.editingIndex = null;
      this.form = {
        kode: '',
        judul: '',
        kategori: '',
        upbjj: '',
        lokasiRak: '',
        harga: 0,
        qty: 0,
        safety: 0,
        catatanHTML: ''
      };
    },
    saveItem(){
      // basic validation
      if (!this.form.kode || !this.form.judul) { alert('Isi kode & judul'); return; }
      // if adding new, ensure kode unique
      if (this.editingIndex === null) {
        if (this.stok.some(s=>s.kode === this.form.kode)) { alert('Kode sudah ada'); return; }
        this.stok.push(Object.assign({}, this.form));
      } else {
        Vue.set(this.stok, this.editingIndex, Object.assign({}, this.form));
      }
      this.persist();
      this.resetForm();
    },
    deleteItem(){
      if (this.editingIndex===null) return;
      if (!confirm('Hapus item ini?')) return;
      this.stok.splice(this.editingIndex,1);
      this.persist();
      this.resetForm();
    },
    resetFilters(){
      this.filters.upbjj = '';
      this.filters.kategori = '';
      this.filters.special = '';
      this.sortBy = 'judul';
      this.sortDir = 'asc';
    },
    persist(){
      // save to localStorage optional
      try {
        const payload = { stok: this.stok, tracking: this.tracking };
        localStorage.setItem('sitta_stok_data', JSON.stringify(payload));
      } catch(e){ /* ignore */ }
    }
  },
  watch: {
    // watcher 1: when user selects upbjj, clear kategori filter if not in options
    'filters.upbjj'(val){
      if (val === '') {
        // no upbjj -> leave kategori as-is
        return;
      }
      if (this.filters.kategori && !this.kategoriOptions.includes(this.filters.kategori)){
        this.filters.kategori = '';
      }
    },
    // watcher 2: persist changes when stok changes
    stok: {
      handler(){ this.persist(); },
      deep:true
    }
  }
});