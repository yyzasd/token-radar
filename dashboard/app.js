/* Token Radar — the board page. Reads window.RADAR (written by main.ts from the
   same board.json), filters, sorts and renders it. No network: no fetch, no links out. */
(function () {
  var D = window.RADAR;
  if (!D || !D.rows) {
    document.getElementById('rows').innerHTML = '<tr><td colspan="8">No radar data loaded.</td></tr>';
    return;
  }

  var $ = function (id) { return document.getElementById(id); };
  var fmtMoney = function (n) {
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  };
  var fmtPct = function (v) {
    if (v === null || v === undefined) return '—';
    return (v > 0 ? '+' : '') + v.toFixed(1) + '%';
  };
  var fmtAge = function (days) {
    if (days === null || days === undefined) return '—';
    if (days < 30) return days + 'd';
    if (days < 365) return Math.round(days / 30) + 'mo';
    return (days / 365).toFixed(1) + 'y';
  };
  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var moneyLong = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };

  $('asof').textContent = D.as_of;
  $('source').textContent = D.source;
  var totalImplied = D.rows.reduce(function (a, r) { return a + r.implied_value_usd; }, 0);
  $('stats').innerHTML =
    '<div class="stat"><b>' + D.board_size + '</b><span>launch candidates ranked</span></div>' +
    '<div class="stat"><b>' + D.watchlist_size + '</b><span>on the watchlist</span></div>' +
    '<div class="stat"><b>' + D.early_size + '</b><span>early candidates below the floor</span></div>' +
    '<div class="stat"><b>' + fmtMoney(totalImplied) + '</b><span>combined implied value</span></div>' +
    '<div class="stat"><b>' + fmtMoney(D.rows[0].implied_value_usd) + '</b><span>top implied value · #' + D.rows[0].rank + ' ' + esc(D.rows[0].name) + '</span></div>';

  // Filter options, from the data itself.
  var cats = {}, chains = {};
  D.rows.forEach(function (r) {
    if (r.category) cats[r.category] = 1;
    (r.chains || []).forEach(function (c) { chains[c] = 1; });
  });
  Object.keys(cats).sort().forEach(function (c) {
    $('cat').appendChild(new Option(c + ' (' + D.rows.filter(function (r) { return r.category === c; }).length + ')', c));
  });
  Object.keys(chains).sort().forEach(function (c) { $('chain').appendChild(new Option(c, c)); });

  var openSlug = null;

  function filtered() {
    var q = $('q').value.trim().toLowerCase();
    var cat = $('cat').value, chain = $('chain').value, scope = $('scope').value;
    var rows = D.rows.filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      if (cat && r.category !== cat) return false;
      if (chain && (r.chains || []).indexOf(chain) < 0) return false;
      if (scope === 'watchlist' && !r.on_watchlist) return false;
      if (scope === 'early' && r.on_watchlist) return false;
      return true;
    });
    var sort = $('sort').value;
    var by = {
      value: function (a, b) { return b.implied_value_usd - a.implied_value_usd; },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
      growth: function (a, b) { return (b.change_7d || 0) - (a.change_7d || 0); },
      age: function (a, b) { return (b.age_days || 0) - (a.age_days || 0); },
      name: function (a, b) { return a.name.localeCompare(b.name); },
    }[sort] || function (a, b) { return a.rank - b.rank; };
    return rows.slice().sort(by);
  }

  function render() {
    var rows = filtered();
    $('count').textContent = rows.length + ' of ' + D.rows.length + ' candidates shown' +
      (rows.length !== D.rows.length ? ' — clear a filter to see the whole board.' : '.');
    var html = rows.map(function (r) {
      var chg = r.change_7d === null ? '—' : '<span class="' + (r.change_7d >= 0 ? 'up' : 'down') + '">' + fmtPct(r.change_7d) + '</span>';
      var tag = r.on_watchlist
        ? '<span class="tag watch">watchlist</span>'
        : '<span class="tag early">early</span>';
      return '<tr data-slug="' + esc(r.slug) + '"' + (r.slug === openSlug ? ' class="open"' : '') + '>' +
        '<td class="num rank">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span>' + tag + '<span class="slug">' + esc(r.slug) + '</span></td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc((r.chains || []).slice(0, 2).join(', ') || '—') + '</td>' +
        '<td class="num">' + fmtMoney(r.tvl_usd) + '</td>' +
        '<td class="num">' + chg + '</td>' +
        '<td class="num">' + fmtAge(r.age_days) + '</td>' +
        '<td class="num"><strong>' + fmtMoney(r.implied_value_usd) + '</strong></td></tr>';
    }).join('');
    $('rows').innerHTML = html || '<tr><td colspan="8">Nothing matches these filters.</td></tr>';
    $('boardnote').textContent = 'Ranks are by implied value (rank 1 is the most valuable). ' +
      '“Watchlist” rows are the snapshot’s own watchlist; “early” rows are launch candidates below its $50M floor. ' +
      'Every row records no token — the snapshot’s record, not proof it has none.';
  }

  function showDetail(slug) {
    var r = null;
    D.rows.forEach(function (x) { if (x.slug === slug) r = x; });
    var box = $('detail');
    if (!r) { box.hidden = true; box.innerHTML = ''; openSlug = null; render(); return; }
    openSlug = slug;
    var base = Math.round(r.tvl_usd * D.model.base_multiple);
    var growthPct = Math.max(D.model.growth_floor, Math.min(D.model.growth_cap, r.change_7d === null ? 0 : r.change_7d));
    var steps = (r.farm_steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    box.innerHTML =
      '<button class="close" id="closedetail">Close ×</button>' +
      '<h2>#' + r.rank + ' · ' + esc(r.name) + '</h2>' +
      '<p class="sub">' + esc(r.slug) + ' · ' + esc(r.category || 'uncategorised') + ' · ' +
      esc((r.chains || []).join(', ') || 'no chain listed') + ' · listed ' + (r.listed_at || 'date unknown') + '</p>' +
      '<div class="badges"><span class="badge pre">Records no token</span>' +
      (r.on_watchlist ? '<span class="badge watch">On the watchlist</span>' : '<span class="badge early">Early candidate · below the $50M floor</span>') +
      '</div>' +
      '<div class="kv">' +
      '<div><b>' + fmtMoney(r.implied_value_usd) + '</b><span>implied value</span></div>' +
      '<div><b>' + fmtMoney(r.tvl_usd) + '</b><span>TVL</span></div>' +
      '<div><b>' + fmtPct(r.change_7d) + '</b><span>TVL change, 7 days</span></div>' +
      '<div><b>' + fmtAge(r.age_days) + '</b><span>listed with no token</span></div></div>' +
      '<h3>How its implied value is worked out</h3>' +
      '<table class="math"><thead><tr><th>Step</th><th class="num">Figure</th></tr></thead><tbody>' +
      '<tr><td>TVL × 0.25 (base)</td><td class="num">' + moneyLong(base) + '</td></tr>' +
      '<tr><td>Growth multiplier — 1 + ' + growthPct.toFixed(1) + '% × 0.6</td><td class="num">× ' + r.growth_multiplier.toFixed(4) + '</td></tr>' +
      '<tr><td>Maturity multiplier — ' + (r.age_days === null ? 'age unknown, 365 days assumed' : r.age_days + ' days listed') + '</td><td class="num">× ' + r.maturity_multiplier.toFixed(4) + '</td></tr>' +
      '<tr><td><strong>Implied value</strong></td><td class="num"><strong>' + moneyLong(r.implied_value_usd) + '</strong></td></tr>' +
      '</tbody></table>' +
      '<h3>How to farm it — 7 steps</h3><ol class="steps">' + steps + '</ol>' +
      '<p class="note">Each step states what it costs and how long it takes. Never pay anyone to claim for you, ' +
      'and never send funds to an address from a message or a search ad — claim only from links the protocol itself publishes.</p>';
    box.hidden = false;
    $('closedetail').addEventListener('click', function () { showDetail(null); });
    box.scrollIntoView({ block: 'nearest' });
    render();
  }

  $('rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-slug]');
    if (tr) showDetail(tr.getAttribute('data-slug'));
  });
  ['q', 'cat', 'chain', 'scope', 'sort'].forEach(function (id) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  });

  // Already-trading comparison table.
  $('live').innerHTML = D.live.map(function (p) {
    return '<tr><td><span class="name">' + esc(p.name) + '</span><span class="slug">' + esc(p.slug) + '</span></td>' +
      '<td>' + esc(p.category || '—') + '</td>' +
      '<td class="num">' + fmtMoney(p.tvl_usd) + '</td>' +
      '<td class="num">' + (p.mcap_usd === null ? '—' : fmtMoney(p.mcap_usd)) + '</td>' +
      '<td class="num">' + fmtPct(p.change_7d) + '</td></tr>';
  }).join('');

  // Deep links for screenshots and sharing: #detail=<slug>, #cat=<category>, #scope=watchlist|early.
  function applyHash() {
    var h = (location.hash || '').replace(/^#/, '');
    var parts = h.split('&');
    parts.forEach(function (part) {
      var kv = part.split('=');
      if (kv[0] === 'cat' && kv[1]) $('cat').value = decodeURIComponent(kv[1]);
      if (kv[0] === 'scope' && kv[1]) $('scope').value = decodeURIComponent(kv[1]);
      if (kv[0] === 'q' && kv[1]) $('q').value = decodeURIComponent(kv[1]);
    });
    render();
    parts.forEach(function (part) {
      var kv = part.split('=');
      if (kv[0] === 'detail' && kv[1]) showDetail(decodeURIComponent(kv[1]));
    });
  }
  window.addEventListener('hashchange', applyHash);
  applyHash();
})();
