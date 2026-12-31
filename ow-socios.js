/* Nada con OW · inscripción y pago de la cuota mensual (PAGO ÚNICO)
   Se monta solo en <div id="ow-socios"></div>.
   Una sola opción: $45.000 por transferencia al alias PROFESDEPILETA + $40.000 por transferencia al alias soldemayo.1920 (Club Sol de Mayo).
   Solo se piden nombre, apellido y teléfono. El Apps Script controla en Mercado Pago lo que entra a PROFESDEPILETA: la persona transfiere, toca «Verificar» y recién ahí
   puede enviar la ficha; la cuota queda acreditada sola. La transferencia al club es otra cuenta: no se puede comprobar desde acá, la persona envía el comprobante a la secretaría. */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbxIaZeJVEvJ5pVyrxjSVmxo0oH5Be25zwl6ysPXzY9eNGm8g-TA8unT7LqdKIZWJJsKlg/exec';
  /* Valores solo para mostrar: el cobro real lo fija el Apps Script (SOCIO_CUOTA_ALIAS / SOCIO_CUOTA_CLUB) */
  var CUOTA = 45000, CLUB = 40000;
  var CLUB_ALIAS = 'soldemayo.1920';
  var CLUB_CONTACTO = '';   /* teléfono o mail de la secretaría del Club Sol de Mayo para el comprobante (opcional: si lo completás, se muestra) */
  var LS = 'ow-socio-pendiente';

  function plata(n) { return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }

  function hoy() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  /* meses que se pueden pagar: desde enero 2027. Mismo criterio que el Apps Script (SOCIO_MESES). */
  var MESES_OK = [{clave: '2027-01', texto: 'Enero 2027'}, {clave: '2027-02', texto: 'Febrero 2027'}];
  function mesInicial() { var h = hoy().slice(0, 7); for (var i = 0; i < MESES_OK.length; i++) if (MESES_OK[i].clave >= h) return MESES_OK[i].clave; return MESES_OK[MESES_OK.length - 1].clave; }
  function opcionesMes() { var ini = mesInicial(); return MESES_OK.map(function (x) { return '<option value="' + x.clave + '"' + (x.clave === ini ? ' selected' : '') + '>' + x.texto + '</option>'; }).join(''); }
  var ALIAS = 'PROFESDEPILETA';

  var CSS = '' +
    '.ows-k{font-family:"Bebas Neue",sans-serif;letter-spacing:4px;font-size:14px;color:#c9a24d}' +
    '.ows-h{font-family:"Bebas Neue",sans-serif;font-weight:400;font-size:38px;line-height:1;margin:2px 0 8px;color:#fff}' +
    '.ows-sub{margin:0 0 16px;font-size:14.5px;line-height:1.55;color:#a9c6d6}' +
    '.ows-i0{margin:0 0 20px}.ows-i0 p{margin:0 0 12px;font-size:16px;line-height:1.6;color:#dceaf2}' +
    '.ows-i1,.ows-i2{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:12px;margin-bottom:10px;font-size:15px;line-height:1.5;color:#fff;font-weight:600}' +
    '.ows-i1{background:rgba(27,204,206,.12);border:1px solid rgba(27,204,206,.55)}' +
    '.ows-i2{background:rgba(201,162,77,.14);border:1px solid rgba(201,162,77,.55)}' +
    '.ows-i1 .ic,.ows-i2 .ic{flex:0 0 auto;font-size:22px;line-height:1}.ows-i2 .ic.p{font-family:"Bebas Neue",sans-serif;font-size:26px;color:#EDC264}.ows-i2 b{color:#EDC264}' +
    '.ows select{width:100%;padding:13px 14px;border-radius:10px;border:2px solid #1a5678;background:#08202f;color:#fff;font-size:16px;font-family:inherit;font-weight:600;text-transform:none;letter-spacing:0;color-scheme:dark}' +
    '.ows select:focus{outline:none;border-color:#1BCCCE;box-shadow:0 0 0 3px rgba(27,204,206,.25)}' +
    '.ows{max-width:860px;margin:0 auto;padding:28px 28px 30px;border-radius:20px;background:#0f3350;border:1px solid #1a5678;color:#eaf3f8;box-shadow:0 18px 44px rgba(0,0,0,.35);font-family:"Barlow",system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;box-sizing:border-box}' +
    '.ows *{box-sizing:border-box}' +
    '.ows-g{display:grid;grid-template-columns:1fr 1fr;gap:16px 18px}' +
    '.ows-f{display:flex;flex-direction:column;gap:7px;font-weight:700;font-size:12.5px;letter-spacing:.09em;text-transform:uppercase;color:#8fd4f5;min-width:0}' +
    '.ows-f.full{grid-column:1/-1}' +
    '.ows input[type=text],.ows input[type=tel],.ows input[type=email],.ows input[type=date]{width:100%;padding:13px 14px;border-radius:10px;border:2px solid #1a5678;background:#08202f;color:#fff;font-size:16px;font-family:inherit;font-weight:600;text-transform:none;letter-spacing:0;color-scheme:dark;min-width:0}' +
    '.ows input::placeholder{color:#5f8396;font-weight:500}' +
    '.ows input[type=text]:focus,.ows input[type=tel]:focus,.ows input[type=email]:focus,.ows input[type=date]:focus{outline:none;border-color:#1BCCCE;box-shadow:0 0 0 3px rgba(27,204,206,.25)}' +
    '.ows-edad{min-height:18px;font-size:13.5px;font-weight:700;letter-spacing:0;text-transform:none;color:#7ee0a4}' +
    '.ows-resumen{padding:14px 16px;border-radius:12px;background:rgba(27,204,206,.1);border:1px solid rgba(27,204,206,.45);font-size:15px;line-height:1.5;color:#dceaf2;letter-spacing:0;text-transform:none;font-weight:500}' +
    '.ows-resumen.full{grid-column:1/-1}' +
    '.ows-resumen b{color:#fff}.ows-resumen .m{font-family:"Bebas Neue",sans-serif;font-size:34px;line-height:1;color:#1BCCCE;font-weight:400}' +
    '.ows-ch{display:flex;gap:9px;flex-wrap:wrap}' +
    '.ows-ch label{cursor:pointer;margin:0;flex:0 0 auto}' +
    '.ows-ch.dos label{flex:1 1 200px}' +
    '.ows-ch input{position:absolute;opacity:0;pointer-events:none}' +
    '.ows-ch span{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:58px;padding:11px 14px;border-radius:12px;background:#08202f;border:2px solid #1a5678;font-weight:800;font-size:16px;letter-spacing:.02em;text-transform:none;color:#eaf3f8;text-align:center;line-height:1.2;transition:background .15s,border-color .15s}' +
    '.ows-ch.dos span{align-items:flex-start;text-align:left;padding:12px 16px}' +
    '.ows-ch.dos small{font-weight:500;font-size:13px;color:#a9c6d6;margin-top:2px;letter-spacing:0}' +
    '.ows-ch label:hover span{border-color:#1BCCCE}' +
    '.ows-ch input:checked+span{background:linear-gradient(135deg,#1BCCCE,#10B3BD);border-color:#1BCCCE;color:#04212e}' +
    '.ows-ch input:checked+span small{color:#06394b}' +
    '.ows-ch input:focus-visible+span{outline:3px solid #fff;outline-offset:2px}' +
    '.ows-ter{display:flex;gap:11px;align-items:flex-start;font-size:15px;line-height:1.5;color:#eaf3f8;cursor:pointer;text-transform:none;letter-spacing:0;font-weight:500}' +
    '.ows-ter input{flex:0 0 auto;width:22px;height:22px;margin:1px 0 0;accent-color:#1BCCCE;cursor:pointer}' +
    '.ows details{margin-top:8px;font-size:13.5px;line-height:1.6;color:#bcd6e4;text-transform:none;letter-spacing:0;font-weight:500}' +
    '.ows summary{cursor:pointer;color:#8fd4f5;font-weight:700}' +
    '.ows details ul{margin:8px 0 0;padding-left:20px}' +
    '.ows-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;margin-top:22px;padding:16px 20px;border:0;border-radius:999px;background:linear-gradient(270deg,#D08231,#1BCCCE);color:#04212e;font-family:"Bebas Neue",sans-serif;font-size:28px;letter-spacing:1.5px;cursor:pointer;text-decoration:none;box-shadow:0 12px 30px rgba(27,204,206,.25);transition:transform .15s,opacity .15s}' +
    '.ows-btn:hover:not(:disabled){transform:translateY(-2px)}' +
    '.ows-btn:disabled{opacity:.55;cursor:wait}' +
    '.ows-btn.sec{background:transparent;border:2px solid #1BCCCE;color:#8fd4f5;box-shadow:none;font-size:20px;padding:11px 18px;margin-top:12px}' +
    '.ows-hint{display:none;margin-top:14px;padding:11px 14px;border-radius:10px;background:#fff;color:#8a1c10;font-weight:800;font-size:14.5px;border:2px solid #d43b25}' +
    '.ows-err{margin-top:14px;padding:11px 14px;border-radius:10px;background:#fff;color:#8a1c10;font-weight:800;font-size:14.5px;border:2px solid #d43b25}' +
    '.ows-ok{padding:6px 4px;text-align:center}' +
    '.ows-ok .big{font-family:"Bebas Neue",sans-serif;font-size:44px;line-height:1;color:#7ee0a4;margin:2px 0 8px}' +
    '.ows-ok p{margin:0 0 8px;font-size:16px;line-height:1.6;color:#eaf3f8}' +
    '.ows-tb{padding:16px 16px 18px;border:2px solid #c9a24d;border-radius:16px;background:rgba(201,162,77,.08)}' +
    '.ows-tbrow{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap}' +
    '.ows-tbtxt{flex:1 1 260px;min-width:0;text-transform:none;letter-spacing:0}' +
    '.ows-tbtxt .tk{display:block;font-family:"Bebas Neue",sans-serif;letter-spacing:3px;font-size:19px;line-height:1.25;color:#c9a24d;font-weight:400}' +
    '.ows-tbtxt .tk b{color:#fff;font-weight:400}' +
    '.ows-tbtxt .ts{display:block;margin-top:2px;font-size:14px;font-weight:800;color:#7ee0a4}' +
    '.ows-tbtxt .tm{display:block;font-family:"Bebas Neue",sans-serif;font-size:54px;line-height:1;color:#fff;margin-top:2px;font-weight:400;letter-spacing:1px}' +
    '.ows-cpy{margin-top:8px;background:transparent;border:1px solid #1BCCCE;color:#8fd4f5;border-radius:999px;padding:6px 14px;font:700 13px Barlow,Inter,sans-serif;cursor:pointer}' +
    '.ows-chk{flex:0 1 300px;display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:14px;border:2px solid #1BCCCE;background:transparent;color:#eaf3f8;font:800 15px/1.25 Barlow,Inter,sans-serif;text-align:left;cursor:pointer;text-transform:none;letter-spacing:0}' +
    '.ows-chk .bx{flex:0 0 auto;width:28px;height:28px;border-radius:8px;border:2px solid #1BCCCE;display:flex;align-items:center;justify-content:center;font-size:20px;color:#04212e;background:transparent}' +
    '.ows-chkcol{flex:0 1 320px;display:flex;flex-direction:column;gap:10px;min-width:0}.ows-chkcol .ows-chk{flex:0 0 auto;width:100%}.ows-chk small{display:block;font-weight:500;font-size:12px;line-height:1.3;opacity:.9;margin-top:2px}' +
    '.ows-chk.on{background:#1f7a4d;border-color:#7ee0a4;color:#fff}' +
    '.ows-chk:disabled{opacity:.7;cursor:wait}' +
    '.ows-vp{display:flex;flex-direction:column;gap:5px;font-weight:700;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#8fd4f5}.ows-vp small{font-weight:500;font-size:12px;letter-spacing:0;text-transform:none;color:#a9c6d6;line-height:1.35}' +
    '.ows-vmsg{font-size:14px;line-height:1.45;font-weight:600;color:#ffd58a;text-transform:none;letter-spacing:0}.ows-vmsg:empty{display:none}.ows-vmsg.ok{color:#7ee0a4}' +
    '.ows-chk.on .bx{background:#7ee0a4;border-color:#7ee0a4}' +
    '.ows-falta{margin-top:10px;text-align:center;font-size:13.5px;line-height:1.5;color:#ffd58a;font-weight:700}' +
    '.ows-falta.ok{color:#7ee0a4}' +
    '.ows-btn.off,.ows-btn:disabled.off{opacity:.4;cursor:not-allowed;filter:grayscale(.6)}' +
    '.ows-cuota{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px}' +
    '.ows-cuota>div{padding:14px 16px;border-radius:14px;border:2px solid;text-transform:none;letter-spacing:0}' +
    '.ows-cuota .a{background:#fff3bf;border-color:#f2c230;color:#4a3b00}' +
    '.ows-cuota .c{background:#d6effa;border-color:#7cc8ec;color:#06364b}' +
    '.ows-cuota em{display:block;font-style:normal;font-family:"Bebas Neue",sans-serif;font-size:16px;letter-spacing:3px}' +
    '.ows-cuota .a em{color:#8a6a00}.ows-cuota .c em{color:#0b6a93}' +
    '.ows-cuota b{display:block;font-family:"Bebas Neue",sans-serif;font-weight:400;font-size:50px;line-height:1.05;margin-top:2px}' +
    '.ows-cuota .a b{color:#4a3b00}.ows-cuota .c b{color:#06364b}' +
    '.ows-cuota small{display:block;font-size:14px;font-weight:600;line-height:1.45;margin-top:2px}' +
    '.ows-cuota .al{display:inline-block;margin-top:8px;padding:6px 14px;border-radius:10px;font-family:"Bebas Neue",sans-serif;font-size:24px;letter-spacing:2px;background:#fff}' +
    '.ows-cuota .a .al{color:#4a3b00;border:2px solid #f2c230}.ows-cuota .c .al{color:#06364b;border:2px solid #7cc8ec}' +
    '.ows-cuota .cp{display:block;margin-top:8px;border-radius:999px;padding:6px 14px;font:800 13px Barlow,Inter,sans-serif;cursor:pointer;background:transparent}' +
    '.ows-cuota .a .cp{border:2px solid #8a6a00;color:#4a3b00}.ows-cuota .c .cp{border:2px solid #0b6a93;color:#06364b}' +
    '.ows-tb.y{border-color:#f2c230;background:rgba(242,194,48,.10)}' +
    '.ows-tb.c{border-color:#7cc8ec;background:rgba(124,200,236,.12)}' +
    '.ows-tb.c .ows-tbtxt .tk{color:#9fdcf5}' +
    '.ows-lista{margin-top:28px;padding-top:22px;border-top:1px solid #1a5678;text-transform:none;letter-spacing:0}' +
    '.ows-lista .lk{font-family:"Bebas Neue",sans-serif;letter-spacing:4px;font-size:14px;color:#c9a24d}' +
    '.ows-lista .lh{font-family:"Bebas Neue",sans-serif;font-weight:400;font-size:30px;line-height:1;margin:2px 0 12px;color:#fff}' +
    '.ows-lm{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}' +
    '.ows-lm button{background:#08202f;border:2px solid #1a5678;color:#eaf3f8;border-radius:999px;padding:7px 16px;font:800 14px Barlow,Inter,sans-serif;cursor:pointer}' +
    '.ows-lm button.on{background:#1BCCCE;border-color:#1BCCCE;color:#04212e}' +
    '.ows-lt{width:100%;border-collapse:collapse;font-size:15px}' +
    '.ows-lt th{text-align:left;font-weight:800;font-size:12px;letter-spacing:.09em;text-transform:uppercase;color:#8fd4f5;padding:6px 8px;border-bottom:2px solid #1a5678}' +
    '.ows-lt td{padding:9px 8px;border-bottom:1px solid rgba(26,86,120,.6);color:#eaf3f8}' +
    '.ows-lt td.m,.ows-lt th.m{text-align:right;white-space:nowrap}.ows-lt td.f{white-space:nowrap;color:#a9c6d6}.ows-lt td.n{font-weight:700}' +
    '.ows-lt tfoot td{font-weight:800;color:#7ee0a4;border-bottom:0;padding-top:12px}' +
    '.ows-cand summary{cursor:pointer;color:#8fd4f5;font-weight:700;font-size:14px}' +
    '.ows-cr{display:flex;gap:10px;margin-top:10px;flex-wrap:wrap}.ows-cr input{flex:1 1 200px;padding:11px 14px;border-radius:10px;border:2px solid #1a5678;background:#08202f;color:#fff;font-size:16px;font-family:inherit}' +
    '.ows-cr button{flex:0 0 auto;border:0;border-radius:999px;padding:11px 20px;background:#1BCCCE;color:#04212e;font-family:"Bebas Neue",sans-serif;font-size:20px;letter-spacing:1.5px;cursor:pointer}' +
    '.ows-lerr{margin-top:8px;font-size:13.5px;font-weight:700;color:#ffd58a}.ows-lerr:empty{display:none}' +
    '.ows-lvacio{font-size:14.5px;color:#a9c6d6;padding:6px 0}' +
    '@media (max-width:640px){.ows-lt{font-size:13.5px}.ows-lt th,.ows-lt td{padding:8px 4px}}' +
    '.ows-nota{margin-top:8px;text-transform:none;letter-spacing:0;font-weight:500;font-size:13px;line-height:1.45;color:#a9c6d6}' +
    '.ows-chk:disabled.dni{opacity:.55;cursor:not-allowed}' +
    '@media (max-width:640px){.ows-cuota{grid-template-columns:1fr}.ows-cuota b{font-size:44px}.ows{padding:20px 16px 22px;border-radius:16px}.ows-g{grid-template-columns:1fr}.ows-btn{font-size:24px}.ows-chk{flex:1 1 100%}.ows-chkcol{flex:1 1 100%}.ows-tbtxt .tm{font-size:46px}.ows-tbtxt .tk{font-size:17px}}';

  function montar(host) {
    if (host.getAttribute('data-ows')) return;
    host.setAttribute('data-ows', '1');
    if (!document.getElementById('ows-css')) { var st = document.createElement('style'); st.id = 'ows-css'; st.textContent = CSS; document.head.appendChild(st); }

    var contacto = CLUB_CONTACTO ? ' (' + esc(CLUB_CONTACTO) + ')' : '';
    host.innerHTML =
      '<div class="ows" id="ows-box">' +
      '<form id="ows-form" novalidate>' +
      '<div class="ows-k">NADA CON OW</div><h3 class="ows-h">INSCRIPCIÓN Y PAGO DE LA CUOTA</h3>' +
      '<p class="ows-sub">Pagás la cuota con dos transferencias. Completá tus datos, transferí al alias de Profe de Pileta y tocá «Verificar»: revisamos en Mercado Pago que haya llegado, tu cuota queda cargada sola en el mes que elegiste y le avisamos por email a la organización. La transferencia al Club Sol de Mayo la hacés aparte, con el comprobante a la secretaría del club.</p>' +
      '<div class="ows-i0"><p>Pensado para nuestros nadadores y para la gente de Viedma que nos conoce y se quiere sumar.</p></div>' +
      '<div class="ows-g">' +
      '<div class="ows-f full">La cuota mensual tiene dos transferencias<div class="ows-cuota">' +
      '<div class="a"><em>1 · PROFE DE PILETA</em><b>' + plata(CUOTA) + '</b><small>Alias de Mercado Pago:</small><span class="al">' + ALIAS + '</span><button type="button" class="cp" data-alias="' + ALIAS + '">Copiar alias</button></div>' +
      '<div class="c"><em>2 · CLUB SOL DE MAYO</em><b>' + plata(CLUB) + '</b><small>Alias:</small><span class="al">' + CLUB_ALIAS + '</span><button type="button" class="cp" data-alias="' + CLUB_ALIAS + '">Copiar alias</button></div>' +
      '</div></div>' +
      '<label class="ows-f full">Mes que vas a pagar<select id="ows-mes">' + opcionesMes() + '</select></label>' +
      '<div class="ows-f full" style="text-transform:none;letter-spacing:0;font-weight:700;color:#eaf3f8;font-size:15px;margin-top:6px;"><span>Tus datos:</span></div>' +
      '<label class="ows-f">Nombre<input type="text" id="ows-nom" autocomplete="given-name" maxlength="60" placeholder="Tu nombre"></label>' +
      '<label class="ows-f">Apellido<input type="text" id="ows-ape" autocomplete="family-name" maxlength="60" placeholder="Tu apellido"></label>' +
      '<label class="ows-f full">Teléfono (WhatsApp)<input type="tel" id="ows-wa" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="Ej: 2920 123456 (sin 0 ni 15)"></label>' +
      '<div class="ows-f full ows-tb y" id="ows-tbox"><div class="ows-tbrow">' +
      '<div class="ows-tbtxt"><span class="tk">1 · TRANSFERÍ AL ALIAS <b>' + ALIAS + '</b> LA SUMA DE:</span><span class="tm">' + plata(CUOTA) + '</span><span class="ts">Es lo que verificamos acá, en Mercado Pago.</span><button type="button" class="ows-cpy" id="ows-copiar" data-alias="' + ALIAS + '">Copiar alias</button></div>' +
      '<div class="ows-chkcol"><label class="ows-vp">Nombre y apellido de quien transfiere<input type="text" id="ows-pag" autocomplete="off" placeholder="Ej.: Ana Pérez"><small>Tal como figura en Mercado Pago. Si transfiere otra persona, escribí el nombre de esa persona.</small></label>' +
      '<button type="button" class="ows-chk" id="ows-chk" aria-pressed="false"><span class="bx" id="ows-chkbx"></span><span id="ows-chktx">Verificar mi transferencia</span></button><div class="ows-vmsg" id="ows-vmsg" role="status"></div></div>' +
      '</div></div>' +
      '<div class="ows-f full ows-tb c" id="ows-cbox"><div class="ows-tbrow">' +
      '<div class="ows-tbtxt"><span class="tk">2 · TRANSFERÍ AL ALIAS <b>' + CLUB_ALIAS + '</b> LA SUMA DE:</span><span class="tm">' + plata(CLUB) + '</span><span class="ts" style="color:#9fdcf5">Club Sol de Mayo. Hacé esta transferencia por tu cuenta y enviá el comprobante a la secretaría del club' + contacto + '.</span><button type="button" class="ows-cpy" data-alias="' + CLUB_ALIAS + '">Copiar alias</button></div>' +
      '</div></div>' +
      '</div>' +
      '<div id="ows-out"></div>' +
      '<button type="submit" class="ows-btn off" id="ows-go" disabled>PAGUÉ EL MES DE PILETA</button>' +
      '<div class="ows-falta" id="ows-falta"></div>' +
      '</form>' +
      '<div id="ows-pan" style="display:none"></div>' +
      '<div class="ows-lista" id="ows-lista"></div>' +
      '</div>';

    var $ = function (s) { return host.querySelector(s); };
    var form = $('#ows-form'), out = $('#ows-out'), go = $('#ows-go'), falta = $('#ows-falta'), pan = $('#ows-pan'), chk = $('#ows-chk');
    var tok = 0, transf = false, enviando = false, vid = '', verificando = false, vKey = '', reintento = null, pagEditado = false;

    function val(id) { return $(id).value.replace(/\s+/g, ' ').trim(); }
    function datosOk() { return val('#ows-nom').length >= 2 && val('#ows-ape').length >= 2 && val('#ows-wa').replace(/\D/g, '').length >= 8; }
    function clave() { return [val('#ows-nom').toLowerCase(), val('#ows-ape').toLowerCase(), val('#ows-wa').replace(/\D/g, ''), $('#ows-mes').value].join('|'); }
    function soltar(msg) {   /* cambió algo que ata la verificación (nombre, teléfono o mes): hay que volver a verificar */
      if (reintento) { clearTimeout(reintento); reintento = null; }
      transf = false; vid = ''; vKey = ''; verificando = false;
      var vm = $('#ows-vmsg'); vm.className = 'ows-vmsg'; vm.textContent = msg || '';
    }

    function refrescar() {
      if (!pagEditado && !transf && !verificando) $('#ows-pag').value = (val('#ows-nom') + ' ' + val('#ows-ape')).trim();
      if (transf && vKey !== clave()) soltar('Cambiaste tus datos o el mes: volvé a verificar la transferencia.');
      $('#ows-chktx').innerHTML = transf ? 'Pago verificado en Mercado Pago' : (verificando ? 'Verificando…' : 'Verificar mi transferencia<small>' + (datosOk() ? 'tocá cuando ya hayas transferido' : 'primero completá tus datos') + '</small>');
      chk.disabled = verificando || transf; $('#ows-pag').disabled = transf || verificando;
      chk.className = 'ows-chk' + (transf ? ' on' : '') + (!datosOk() && !transf ? ' dni' : ''); chk.setAttribute('aria-pressed', transf ? 'true' : 'false'); $('#ows-chkbx').textContent = transf ? '✔' : '';
      var fl = faltante();
      go.disabled = !!fl || enviando; go.className = 'ows-btn' + (fl ? ' off' : '');
      falta.className = 'ows-falta' + (fl ? '' : ' ok');
      falta.textContent = fl ? '👆 Para activar «Pagué el mes de pileta»: ' + fl : '✔ Todo listo: apretá «Pagué el mes de pileta».';
    }
    function faltante() {
      if (val('#ows-nom').length < 2) return 'escribí tu nombre.';
      if (val('#ows-ape').length < 2) return 'escribí tu apellido.';
      if (val('#ows-wa').replace(/\D/g, '').length < 8) return 'revisá el teléfono: con característica, sin 0 ni 15.';
      if (!transf) return 'transferí ' + plata(CUOTA) + ' al alias ' + ALIAS + ', escribí quién transfiere y tocá «Verificar mi transferencia»: revisamos en Mercado Pago que haya llegado.';
      return null;
    }
    form.addEventListener('input', function (ev) { if (ev.target && ev.target.id === 'ows-pag') pagEditado = true; refrescar(); });
    form.addEventListener('change', refrescar);

    function intentarVerificar(n) {
      var vm = $('#ows-vmsg'), pg = val('#ows-pag'), mi = tok, k = clave();
      post({accion: 'verificarPagoSocio', nombre: val('#ows-nom'), apellido: val('#ows-ape'), whatsapp: val('#ows-wa'), mes: $('#ows-mes').value, pagador: pg}).then(function (j) {
        if (mi !== tok || !verificando) return;
        if (j && j.ok) { verificando = false; transf = true; vid = j.vid || ''; vKey = k; vm.className = 'ows-vmsg ok'; vm.textContent = '✔ Encontramos tu transferencia de ' + plata(CUOTA) + (j.sinNombre ? ' (el banco no informó quién la hizo: la organización la controla a mano)' : '') + '. Tocá «Pagué el mes de pileta».'; refrescar(); return; }
        if (j && j.buscando && n < 3) { vm.className = 'ows-vmsg'; vm.textContent = 'Todavía no aparece en Mercado Pago. Sigo buscando…'; reintento = setTimeout(function () { reintento = null; intentarVerificar(n + 1); }, 9000); return; }
        verificando = false; vm.className = 'ows-vmsg'; vm.textContent = (j && j.error) || 'No pudimos verificar el pago. Probá de nuevo en un momento.'; refrescar();
      }).catch(function () { verificando = false; vm.className = 'ows-vmsg'; vm.textContent = 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'; refrescar(); });
    }
    chk.addEventListener('click', function () {
      if (transf || verificando) return;
      var vm = $('#ows-vmsg'), pg = val('#ows-pag');
      if (!datosOk()) { vm.className = 'ows-vmsg'; vm.textContent = 'Completá primero tu nombre, apellido y teléfono.'; return; }
      if (pg.split(' ').filter(function (x) { return x.length >= 2; }).length < 2) { vm.className = 'ows-vmsg'; vm.textContent = 'Escribí nombre y apellido de quien hizo la transferencia.'; $('#ows-pag').focus(); return; }
      verificando = true; vm.className = 'ows-vmsg'; vm.textContent = 'Buscando tu transferencia en Mercado Pago…'; refrescar();
      intentarVerificar(0);
    });
    [].forEach.call(host.querySelectorAll('[data-alias]'), function (b) {
      b.addEventListener('click', function () {
        var al = b.getAttribute('data-alias'), orig = b.textContent, ok = function () { b.textContent = '¡Alias copiado!'; setTimeout(function () { b.textContent = orig === '¡Alias copiado!' ? 'Copiar alias' : orig; }, 2200); };
        function sel() { try { var t = document.createElement('textarea'); t.value = al; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t); ok(); } catch (e) { b.textContent = 'Alias: ' + al; } }
        try { navigator.clipboard.writeText(al).then(ok, sel); } catch (e) { sel(); }
      });
    });
    refrescar();

    /* ---- lista pública de quienes ya pagaron (nombre, fecha y monto) ---- */
    var listaDatos = null, listaMes = '', listaClave = '';   /* la lista es solo para la organización: el código se valida en el servidor y no se guarda en ningún lado */
    function pintarCandado(msg) {
      var el = $('#ows-lista'); if (!el) return;
      el.innerHTML = '<details class="ows-cand"><summary>🔒 Lista de pagos (solo organización)</summary><div class="ows-cr"><input type="password" id="ows-lcod" inputmode="numeric" autocomplete="off" placeholder="Código de la organización"><button type="button" id="ows-lver">VER LISTA</button></div><div class="ows-lerr" id="ows-lerr">' + esc(msg || '') + '</div></details>';
      if (msg) el.querySelector('details').open = true;
      var ir = function () { var c = ($('#ows-lcod').value || '').trim(); if (!c) return; $('#ows-lerr').textContent = 'Verificando…'; listaClave = c; cargarLista(true); };
      $('#ows-lver').addEventListener('click', ir);
      $('#ows-lcod').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ir(); } });
    }
    function pintarLista() {
      var el = $('#ows-lista'); if (!el) return;
      if (!listaDatos) { pintarCandado(''); return; }
      var ms = listaDatos.meses || [], pg = listaDatos.pagos || [];
      if (!listaMes) { var sel = $('#ows-mes') ? $('#ows-mes').value : ''; listaMes = sel || (ms[0] && ms[0].clave) || ''; }
      var chips = ms.map(function (m) { var n = pg.filter(function (x) { return x.mesClave === m.clave; }).length; return '<button type="button" data-m="' + esc(m.clave) + '" class="' + (m.clave === listaMes ? 'on' : '') + '">' + esc(m.texto) + ' · ' + n + '</button>'; }).join('');
      var fil = pg.filter(function (x) { return x.mesClave === listaMes; }), tot = 0; fil.forEach(function (x) { tot += x.monto; });
      var mt = ''; ms.forEach(function (m) { if (m.clave === listaMes) mt = m.texto; });
      el.innerHTML = '<div class="lk">NADA CON OW</div><h4 class="lh">YA PAGARON LA CUOTA</h4><div class="ows-lm">' + chips + '</div>' +
        (fil.length ? '<table class="ows-lt"><thead><tr><th>Nombre</th><th>Fecha de pago</th><th class="m">Monto</th></tr></thead><tbody>' +
          fil.map(function (x) { return '<tr><td class="n">' + esc(x.nombre) + '</td><td class="f">' + esc(x.fecha) + '</td><td class="m">' + plata(x.monto) + '</td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td colspan="2">' + fil.length + (fil.length === 1 ? ' persona' : ' personas') + ' · ' + esc(mt) + '</td><td class="m">' + plata(tot) + '</td></tr></tfoot></table>' :
          '<div class="ows-lvacio">Todavía no hay pagos de ' + esc(mt) + '. ¡Sé el primero!</div>');
      [].forEach.call(el.querySelectorAll('.ows-lm button'), function (b) { b.addEventListener('click', function () { listaMes = b.getAttribute('data-m'); pintarLista(); }); });
    }
    function cargarLista(manual) {
      if (!listaClave) { pintarCandado(''); return; }
      post({accion: 'sociosPagaron', clave: listaClave}).then(function (j) {
        if (j && j.ok) { listaDatos = j; pintarLista(); }
        else { listaDatos = null; listaClave = ''; pintarCandado(manual ? ((j && j.error) || 'No se pudo abrir la lista.') : ''); }
      }).catch(function () { if (manual) pintarCandado('No hay conexión con el servidor. Probá de nuevo.'); });
    }
    cargarLista();

    function post(cuerpo) { return fetch(ENDPOINT, {method: 'POST', body: JSON.stringify(cuerpo)}).then(function (r) { return r.json(); }); }
    function error(msg) { out.innerHTML = '<div class="ows-err">' + esc(msg) + '</div>'; }
    function final(html) { tok++; form.style.display = 'none'; pan.style.display = 'block'; pan.innerHTML = html; }

    function ya(p) {
      final('<div class="ows-ok"><div class="big">¡TU CUOTA YA ESTÁ ACREDITADA!</div>' +
        '<p>Tu cuota de <b>' + esc(p.mes) + '</b> ya figura acreditada' + (p.nSocio ? ' (N° ' + esc(p.nSocio) + ')' : '') + '.</p></div>');
    }
    function volver() {
      tok++; pan.innerHTML = ''; pan.style.display = 'none'; form.style.display = '';
      try { form.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch (e) {}
    }
    function pantallaListo(p) {
      final('<div class="ows-ok"><div class="big">' + (p.ver ? '¡PAGO VERIFICADO!' : '¡INSCRIPCIÓN ENVIADA!') + '</div>' +
        '<p>Gracias, <b>' + esc(p.nombre.split(' ')[0]) + '</b>. Tu cuota de <b>' + esc(p.mes) + '</b> quedó anotada: <b>' + plata(p.monto) + '</b> al alias <b>' + esc(p.alias) + '</b>.</p>' +
        '<p>Le avisamos por email a la organización que pagaste <b>' + plata(p.monto) + '</b> (a nombre de <b>' + esc(p.nombre) + '</b>) y quedaste cargado/a en los pagos de <b>' + esc(p.mes) + '</b>.</p>' +
        '<p>Recordá la otra parte: <b>' + plata(CLUB) + '</b> al alias <b>' + CLUB_ALIAS + '</b> del Club Sol de Mayo, con el comprobante a la secretaría del club' + contacto + '.</p>' +
        (p.ver ? '<p style="font-size:14.5px;color:#7ee0a4;font-weight:700;">✔ Tu transferencia a Profe de Pileta está verificada en Mercado Pago: tu cuota ya quedó acreditada.</p></div>' : '</div>') +
        '<button type="button" class="ows-btn sec" id="ows-volver">← VOLVER A LA FICHA</button>');
      pan.querySelector('#ows-volver').addEventListener('click', volver);
    }

    function enviar() {
      if (enviando) return;
      if (faltante()) { refrescar(); return; }
      out.innerHTML = '';
      var datos = {accion: 'socioAlta', evento: 'socio', medio: 'alias', periodo: 'mes', transferido: true, ingreso: vid, nombre: val('#ows-nom'), apellido: val('#ows-ape'), whatsapp: val('#ows-wa'), condicion: 'socio', modalidad: 'pileta', mes: $('#ows-mes').value};
      enviando = true; go.disabled = true; go.textContent = 'GUARDANDO…';
      post(datos).then(function (j) {
        enviando = false; go.textContent = 'PAGUÉ EL MES DE PILETA'; refrescar();
        if (!j || !j.ok) return error((j && j.error) || 'No se pudo enviar la ficha. Probá de nuevo en un rato o escribinos a openwaterrionegro@gmail.com.');
        if (j.yaPagado) return ya(j);
        pantallaListo({ver: !!j.verificado, monto: j.monto || CUOTA, nombre: datos.nombre + ' ' + datos.apellido, mes: j.mes, alias: j.alias || ALIAS});
        cargarLista();
        try { host.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch (e) {}
      }).catch(function () {
        enviando = false; go.textContent = 'PAGUÉ EL MES DE PILETA'; refrescar();
        error('No hay conexión con el servidor. Revisá tu internet y probá de nuevo.');
      });
    }
    form.addEventListener('submit', function (ev) { ev.preventDefault(); enviar(); });
    ls(LS, null);
  }

  function buscar(n) {
    var h = document.getElementById('ow-socios');
    /* las páginas del sitio las dibuja un motor propio (support.js): hay que esperar a que
       termine de dibujar (el contenedor ya está "etiquetado") y recién ahí armar el formulario */
    if (h && (h.hasAttribute('data-dc-tpl') || n > 40)) return setTimeout(function () { var h2 = document.getElementById('ow-socios'); if (h2) montar(h2); }, 900);
    if (n < 120) setTimeout(function () { buscar(n + 1); }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { buscar(0); }); else buscar(0);
  /* red de seguridad: durante los primeros segundos, si el formulario no está en pantalla se vuelve a armar
     (solo si todavía no se envió nada: no pisa la pantalla de pago ni la de «ya sos socio») */
  var vueltas = 0, guardia = setInterval(function () {
    vueltas++;
    var h = document.getElementById('ow-socios');
    if (h && !h.querySelector('.ows') && vueltas > 3) { h.removeAttribute('data-ows'); montar(h); }
    if (vueltas > 40) clearInterval(guardia);
  }, 600);
})();