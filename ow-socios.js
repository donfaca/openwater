/* Socio Open Water · ficha de inscripción + pago de la 1ª cuota
   Se monta solo en <div id="ow-socios"></div>. 
   Habla con el Apps Script de Open Water (acciones socioAlta / estado): guarda la ficha en la
   planilla de socios. El pago es por transferencia al alias de la cuenta; la cuota se confirma a mano en PRIVADO. */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbxIaZeJVEvJ5pVyrxjSVmxo0oH5Be25zwl6ysPXzY9eNGm8g-TA8unT7LqdKIZWJJsKlg/exec';
  /* Valores de la cuota mensual (solo para mostrar: el cobro real lo fija el Apps Script) */
  var PRECIOS = {socio: {solopileta: 25000, rio: 60000, pileta: 40000}, nosocio: {pileta: 100000, rio: 70000}};
  var MEDIO = {rio: 36000, pileta: 24000}; /* híbrido: 40.000 al alias (aguas abiertas) + 40.000 en secretaría (pileta); medio mes = 60 % de la parte al alias. */ /* medio mes = 60 % del mes completo, redondeado (en solo pileta el valor a transferir NO se reduce) */
  var TALLES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  var LS = 'ow-socio-pendiente';

  function plata(n) { return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }

  function hoy() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  /* meses que se pueden pagar (alias o QR): diciembre 2026, enero 2027 y febrero 2027. Mismo criterio que el Apps Script (SOCIO_MESES). */
  var MESES_OK = [{clave: '2026-12', texto: 'Diciembre 2026'}, {clave: '2027-01', texto: 'Enero 2027'}, {clave: '2027-02', texto: 'Febrero 2027'}];
  function listaMeses() { return MESES_OK; }
  function opcionesMes() { return MESES_OK.map(function (x, i) { return '<option value="' + x.clave + '"' + (i === 0 ? ' selected' : '') + '>' + x.texto + '</option>'; }).join(''); }
  var ALIAS = 'PROFESDEPILETA';
  /* true  = «Verificar mi transferencia»: el sistema busca el ingreso en Mercado Pago (lee los mails de MP del Gmail de OW) y recién ahí deja enviar la ficha.
     false = casilla de juramento de la transferencia: la persona tilda y puede enviar la ficha (el pago se confirma a mano en PRIVADO).
     Tiene que coincidir con EXIGIR_VERIFICACION_MP del Apps Script. */
  var VERIFICAR_PAGO = false;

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
    '.ows-planes{display:grid;grid-template-columns:repeat(12,1fr);gap:10px}.ows-planes label.ows-s{grid-column:span 4}.ows-planes label.ows-n{grid-column:span 6}@media (min-width:861px){.ows-planes label.ows-hy b{white-space:nowrap}.ows-planes label.ows-s{grid-column:span 3}.ows-planes label.ows-s.ows-hy{grid-column:span 6}}.ows-gh{grid-column:1/-1;font-family:"Bebas Neue",sans-serif;letter-spacing:3px;font-size:18px;line-height:1.2;color:#eaf3f8;margin-top:4px}.ows-gh i{text-transform:none;font-style:normal;font-family:Barlow,Inter,sans-serif;letter-spacing:0;font-size:13.5px;font-weight:600;color:#a9c6d6}.ows-gn{color:#ffb27a}.ows-gs{color:#7ee0a4}.ows-nrem{display:none;margin-top:8px;padding:9px 12px;border-radius:10px;background:rgba(255,213,138,.14);border:1px solid #ffd58a;color:#ffd58a;font-size:13.5px;font-weight:700;text-transform:none;letter-spacing:0}' +
    '.ows-planes label{cursor:pointer;margin:0;display:block}' +
    '.ows-planes input{position:absolute;opacity:0;pointer-events:none}' +
    '.ows-planes span{display:flex;flex-direction:column;align-items:flex-start;height:100%;padding:12px 14px;border-radius:12px;background:#08202f;border:2px solid #1a5678;color:#eaf3f8;text-transform:none;letter-spacing:0;transition:background .15s,border-color .15s}' +
    '.ows-planes em{font-style:normal;font-family:"Bebas Neue",sans-serif;font-size:15px;letter-spacing:3px;color:#c9a24d}' +
    '.ows-planes strong{font-size:15.5px;font-weight:800;line-height:1.2}' +
    '.ows-planes b{font-family:"Bebas Neue",sans-serif;font-weight:400;font-size:38px;line-height:1.05;color:#fff;margin-top:2px}' +
    '.ows-planes small{font-size:12.5px;font-weight:500;color:#a9c6d6}' +
    '.ows-planes label:hover span{border-color:#1BCCCE}' +
    '.ows-planes input:checked+span{background:linear-gradient(135deg,#1BCCCE,#10B3BD);border-color:#1BCCCE;color:#04212e}' +
    '.ows-planes input:checked+span em,.ows-planes input:checked+span small{color:#06394b}.ows-planes input:checked+span b{color:#04212e}' +
    '.ows-planes input:focus-visible+span{outline:3px solid #fff;outline-offset:2px}' +
    '.ows-planes label.ows-s span{background:#d8f3dc;border-color:#74c69d;color:#0b3d20}' +
    '.ows-planes label.ows-s em{color:#1b7a43}.ows-planes label.ows-s b{color:#0b3d20}.ows-planes label.ows-s small{color:#2d5a3f}' +
    '.ows-planes label.ows-s:hover span{border-color:#2d9d5f}' +
    '.ows-planes label.ows-s input:checked+span{background:#b7e4c7;border-color:#14633a;box-shadow:0 0 0 3px #14633a;color:#0b3d20}' +
    '.ows-planes label.ows-s input:checked+span em{color:#14633a}.ows-planes label.ows-s input:checked+span b{color:#0b3d20}.ows-planes label.ows-s input:checked+span small{color:#1f4a31}' +
    '.ows-planes label.ows-y span{background:#fff3bf;border-color:#f2c230;color:#4a3b00}' +
    '.ows-planes label.ows-y em{color:#8a6a00}.ows-planes label.ows-y b{color:#4a3b00}.ows-planes label.ows-y small{color:#6b5500}' +
    '.ows-planes label.ows-y:hover span{border-color:#d9a400}' +
    '.ows-planes label.ows-y input:checked+span{background:#ffe066;border-color:#8a6a00;box-shadow:0 0 0 3px #8a6a00;color:#4a3b00}' +
    '.ows-planes label.ows-y input:checked+span em{color:#6b5500}.ows-planes label.ows-y input:checked+span b{color:#3a2d00}.ows-planes label.ows-y input:checked+span small{color:#4a3b00}' +
    '.ows-planes label.ows-hy span{background:#c2570a;border-color:#8f3f06;color:#fff}' +
    '.ows-planes label.ows-hy em,.ows-planes label.ows-hy small{color:#fff0e0}.ows-planes label.ows-hy b{color:#fff}.ows-planes b .nw{font-style:normal;white-space:nowrap}@media (min-width:641px) and (max-width:760px){.ows-planes b{font-size:32px}}.ows-planes b .dbr{display:none}@media (min-width:641px) and (max-width:860px){.ows-planes b .dbr{display:inline}}' +
    '.ows-planes label.ows-hy:hover span{border-color:#ffb27a}' +
    '.ows-planes label.ows-hy input:checked+span{background:#8f3f06;border-color:#ffd9b8;box-shadow:0 0 0 3px #f59f4c;color:#fff}' +
    '.ows-planes label.ows-hy input:checked+span em,.ows-planes label.ows-hy input:checked+span small{color:#fff0e0}.ows-planes label.ows-hy input:checked+span b{color:#fff}' +
    '.ows-planes label.ows-n span{background:#a94a0e;border-color:#d9742c;color:#fff}' +
    '.ows-planes label.ows-n em{color:#ffd9b8}.ows-planes label.ows-n b{color:#fff}.ows-planes label.ows-n small{color:#fff0e0}' +
    '.ows-planes label.ows-n:hover span{border-color:#ffb27a}' +
    '.ows-planes label.ows-n input:checked+span{background:#8c3a08;border-color:#fff;box-shadow:0 0 0 3px #d9742c;color:#fff}' +
    '.ows-planes label.ows-n input:checked+span em{color:#ffd9b8}.ows-planes label.ows-n input:checked+span b{color:#fff}.ows-planes label.ows-n input:checked+span small{color:#fff0e0}' +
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
    '.ows-pw{margin-top:22px;padding:16px 16px 18px;border:2px solid #c9a24d;border-radius:16px;background:rgba(201,162,77,.08)}' +
    '.ows-pw .pk{font-family:"Bebas Neue",sans-serif;letter-spacing:4px;font-size:18px;color:#c9a24d}' +
    '.ows-pw .ows-btn{margin-top:12px}.ows-pw .ows-btn.sec{font-size:22px;padding:13px 18px}' +
    '.ows-pw small{display:block;margin-top:8px;font-size:12.5px;line-height:1.5;color:#a9c6d6;text-align:center}' +
    '.ows-alias{display:inline-block;margin:4px 0 2px;padding:8px 16px;border-radius:10px;background:#fff;color:#04212e;font-family:"Bebas Neue",sans-serif;font-size:clamp(20px,7.2vw,34px);letter-spacing:2px;max-width:100%;box-sizing:border-box;overflow:hidden}' +
    '.ows-btn.mp{margin-top:0;background:#1BCCCE;box-shadow:0 12px 30px rgba(27,204,206,.3)}' +
    '.ows-hint{display:none;margin-top:14px;padding:11px 14px;border-radius:10px;background:#fff;color:#8a1c10;font-weight:800;font-size:14.5px;border:2px solid #d43b25}' +
    '.ows-err{margin-top:14px;padding:11px 14px;border-radius:10px;background:#fff;color:#8a1c10;font-weight:800;font-size:14.5px;border:2px solid #d43b25}' +
    '.ows-ok{padding:6px 4px;text-align:center}' +
    '.ows-ok .big{font-family:"Bebas Neue",sans-serif;font-size:44px;line-height:1;color:#7ee0a4;margin:2px 0 8px}' +
    '.ows-ok p{margin:0 0 8px;font-size:16px;line-height:1.6;color:#eaf3f8}' +
    '.ows-pago{display:flex;gap:26px;flex-wrap:wrap;align-items:center}' +
    '.ows-info{flex:1 1 280px;min-width:0}' +
    '.ows-info .k{font-family:"Bebas Neue",sans-serif;letter-spacing:4px;font-size:14px;color:#c9a24d}' +
    '.ows-info .t{font-family:"Bebas Neue",sans-serif;font-size:56px;line-height:1;color:#fff;margin:2px 0 6px}' +
    '.ows-info .d{font-size:15.5px;line-height:1.6;margin:0 0 16px;color:#cfe4ee}' +
    '.ows-qr{flex:0 0 auto;text-align:center;font-size:12.5px;color:#a9c6d6;line-height:1.4}' +
    '.ows-qr div{padding:10px;background:#fff;border-radius:12px;line-height:0;margin-bottom:8px}' +
    '.ows-st{display:flex;align-items:center;gap:10px;margin-top:16px;font-weight:700;font-size:14.5px;color:#eaf3f8}' +
    '.ows-dot{flex:0 0 auto;width:12px;height:12px;border-radius:50%;background:#1BCCCE;animation:owsp 1.2s ease-in-out infinite}' +
    '@keyframes owsp{0%,100%{opacity:1}50%{opacity:.2}}' +
    '.ows-planes small.md{margin-top:3px;font-weight:700}' +
    '.ows-per{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}.ows-per label{flex:1 1 180px;margin:0;cursor:pointer}.ows-per input{position:absolute;opacity:0;pointer-events:none}' +
    '.ows-per span{display:block;text-align:center;padding:12px 14px;border-radius:12px;border:2px solid #1a5678;background:#08202f;color:#eaf3f8;font-weight:800;font-size:15px;text-transform:none;letter-spacing:0}.ows-per span small{font-weight:500;color:#a9c6d6;font-size:12.5px}' +
    '.ows-per input:checked+span{background:#1BCCCE;border-color:#1BCCCE;color:#04212e}.ows-per input:checked+span small{color:#06394b}.ows-per input:focus-visible+span{outline:3px solid #fff;outline-offset:2px}' +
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
    '.ows-fire{display:inline-block;font-size:.95em;margin-right:5px;transform-origin:50% 90%;animation:owfire 1.3s ease-in-out infinite}@keyframes owfire{0%,100%{transform:scale(1) rotate(-3deg)}50%{transform:scale(1.14) rotate(3deg)}}@media (prefers-reduced-motion:reduce){.ows-fire{animation:none}}' +
    '.ows-chk:disabled{opacity:.7;cursor:wait}' +
    '.ows-vp{display:flex;flex-direction:column;gap:5px;font-weight:700;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#8fd4f5}.ows-vp small{font-weight:500;font-size:12px;letter-spacing:0;text-transform:none;color:#a9c6d6;line-height:1.35}' +
    '.ows-vmsg{font-size:14px;line-height:1.45;font-weight:600;color:#ffd58a;text-transform:none;letter-spacing:0}.ows-vmsg:empty{display:none}.ows-vmsg.ok{color:#7ee0a4}' +
    '.ows-chk.on .bx{background:#7ee0a4;border-color:#7ee0a4}' +
    '.ows-gtog{width:100%;display:block;background:transparent;border:2px dashed #c9a24d;color:#f2d98b;border-radius:12px;padding:13px 16px;font:800 15.5px/1.3 Barlow,Inter,sans-serif;text-align:left;cursor:pointer;text-transform:none;letter-spacing:0}.ows-gtog small{display:block;font-weight:500;font-size:12.5px;color:#a9c6d6;margin-top:3px}.ows-gtog.on{border-style:solid;background:rgba(201,162,77,.12)}' +
    '.ows-gnote{margin:12px 0 0;font-size:13.5px;line-height:1.5;color:#cfe4ee;text-transform:none;letter-spacing:0;font-weight:500}' +
    '.ows-xp{margin-top:12px;padding:14px;border:2px solid #1a5678;border-radius:14px;background:rgba(8,32,47,.65)}' +
    '.ows-xph{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;font-family:"Bebas Neue",sans-serif;letter-spacing:3px;font-size:21px;color:#c9a24d}' +
    '.ows-xq{background:transparent;border:1px solid #ff9a90;color:#ff9a90;border-radius:8px;padding:5px 12px;font:700 13px Barlow,Inter,sans-serif;cursor:pointer;letter-spacing:0}' +
    '.ows-xg{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px}.ows-xg .full{grid-column:1/-1}' +
    '.ows-xm{margin-top:10px;font-size:14px;font-weight:800;color:#7ee0a4;text-transform:none;letter-spacing:0}' +
    '.ows-gadd{margin-top:12px;width:100%;background:transparent;border:2px solid #1BCCCE;color:#8fd4f5;border-radius:12px;padding:11px 14px;font:800 15px Barlow,Inter,sans-serif;cursor:pointer;text-transform:none;letter-spacing:0}' +
    '.ows-gres{margin-top:12px;padding:10px 14px;border:1px solid #c9a24d;border-radius:12px;font-size:14.5px;line-height:1.4;color:#eaf3f8;text-transform:none;letter-spacing:0;font-weight:500}.ows-gres div{display:flex;justify-content:space-between;gap:12px;padding:3px 0}.ows-gres div span:first-child{min-width:0;overflow-wrap:anywhere}.ows-gres .tot{border-top:1px solid #c9a24d;margin-top:6px;padding-top:8px;font-weight:800;font-size:17px;color:#fff}' +
    '@media (max-width:640px){.ows-xg{grid-template-columns:1fr}}' +
    '.ows-falta{margin-top:10px;text-align:center;font-size:13.5px;line-height:1.5;color:#ffd58a;font-weight:700}' +
    '.ows-falta.ok{color:#7ee0a4}' +
    '.ows-btn.off,.ows-btn:disabled.off{opacity:.4;cursor:not-allowed;filter:grayscale(.6)}' +
    '@media (max-width:640px){.ows-planes{gap:6px;grid-template-columns:repeat(6,1fr)}.ows-planes label.ows-s{grid-column:span 3}.ows-planes label.ows-s:last-child,.ows-planes label.ows-s.ows-hy{grid-column:span 6}.ows-planes span{padding:9px 7px}.ows-planes b{font-size:22px}.ows-planes strong{font-size:12.5px}.ows-planes small{font-size:11px}.ows-gh{font-size:16px}.ows-gh i{display:block;font-size:12.5px}.ows{padding:20px 16px 22px;border-radius:16px}.ows-g{grid-template-columns:1fr}.ows-btn{font-size:24px}.ows-info .t{font-size:46px}.ows-pago{justify-content:center}.ows-qr{display:none}.ows-chk{flex:1 1 100%}.ows-chkcol{flex:1 1 100%}.ows-tbtxt .tm{font-size:46px}.ows-tbtxt .tk{font-size:17px}#ows-talles{flex-wrap:nowrap;gap:6px}#ows-talles label{flex:1 1 0;min-width:0}#ows-talles span{min-width:0;padding:11px 2px;font-size:15px}}' +
    '@media (max-width:400px){.ows-planes{gap:5px}.ows-planes span{padding:8px 5px}.ows-planes label.ows-s b{font-size:clamp(15px,5vw,20px)}.ows-planes b{font-size:clamp(17px,5.6vw,22px)}.ows-planes strong{font-size:clamp(10.5px,3.3vw,12.5px);overflow-wrap:anywhere}.ows-planes small{font-size:clamp(9.5px,2.9vw,11px)}.ows-gh{font-size:15px}.ows-gh i{font-size:11.5px}}';

  function montar(host) {
    if (host.getAttribute('data-ows')) return;
    host.setAttribute('data-ows', '1');
    if (!document.getElementById('ows-css')) { var st = document.createElement('style'); st.id = 'ows-css'; st.textContent = CSS; document.head.appendChild(st); }

    var talles = TALLES.map(function (t) { return '<label><input type="radio" name="ows-talle" value="' + t + '"><span>' + t + '</span></label>'; }).join('');
    host.innerHTML =
      '<div class="ows" id="ows-box">' +
      '<form id="ows-form" novalidate>' +
      '<div class="ows-k">NADA CON OW</div><h3 class="ows-h">INSCRIPCIÓN Y PAGO DE LA CUOTA</h3>' +
      '<p class="ows-sub">Elegí tu opción y transferí la cuota al alias. Si elegís aguas abiertas o híbrido, completá además tu ficha. Si ya sos socio, completá tus datos igual: te reconocemos por el DNI y pagás el mes que elijas.</p>' +
      '<div class="ows-i0"><p>Pensado para nuestros nadadores y para la gente de Viedma que nos conoce y se quiere sumar.</p>' +
      '<div class="ows-i1"><span class="ic">🌊</span><span>Llená la ficha (obligatorio en aguas abiertas e híbrido) para nadar asegurado por OW en las salidas al río.</span></div>' +
      '<div class="ows-i2"><span class="ic p">+</span><span>La primera cuota incluye la <b>remera oficial</b> de Open Water Río Negro (solo socios). Además, los socios tienen descuentos en las competencias de Open Water.</span></div></div>' +
      '<div class="ows-g">' +
      '<div class="ows-f full">Elegí tu opción de cuota <span style="text-transform:none;letter-spacing:0;font-weight:500;color:#a9c6d6;">(tocá la que quieras)</span><div class="ows-planes" id="ows-planes">' +
      '<div class="ows-gh ows-gs">SOCIO <i>· Con remera de regalo en aguas abiertas e híbrido (pagando el mes completo)</i></div>' +
      '<label class="ows-s ows-y"><input type="radio" name="ows-plan" value="socio:solopileta"><span><strong>Solo pileta</strong><b>' + plata(PRECIOS.socio.solopileta) + '</b><small>por mes, al alias</small><small class="md">Solo mes completo</small><small class="md">No implica ser socio de OW</small></span></label>' +
      '<label class="ows-s"><input type="radio" name="ows-plan" value="socio:rio"><span><strong>Solo aguas abiertas</strong><b>' + plata(PRECIOS.socio.rio) + '</b><small>por mes, al alias</small><small class="md">o medio mes: ' + plata(MEDIO.rio) + '</small></span></label>' +
      '<label class="ows-s ows-hy"><input type="radio" name="ows-plan" value="socio:pileta"><span><strong>Híbrido: aguas abiertas + pileta</strong><b>' + plata(PRECIOS.socio.pileta) + ' <br class="dbr"><i class="nw">+ ' + plata(PRECIOS.socio.pileta) + '</i></b><small>' + plata(PRECIOS.socio.pileta) + ' al alias + ' + plata(PRECIOS.socio.pileta) + ' de pileta en secretaría</small><small class="md">o medio mes: ' + plata(MEDIO.pileta) + ' al alias</small></span></label>' +
      '</div><div class="ows-pnote" style="text-transform:none;letter-spacing:0;font-weight:500;font-size:13px;line-height:1.45;color:#a9c6d6;margin-top:8px">Solo aguas abiertas se abona completo al alias. En <b>Solo pileta</b> transferís al alias el monto indicado y el saldo restante de la cuota se arregla con el Club Sol de Mayo en secretaría, según tu frecuencia de asistencia. En <b>Híbrido</b> transferís al alias los primeros $40.000 (aguas abiertas) y los otros $40.000, que corresponden a la pileta, se pagan en la secretaría del Club Sol de Mayo. El <b>medio mes</b> existe solo para aguas abiertas e híbrido; en híbrido solo reduce el monto que va a PROFESDEPILETA, y el resto lo define la secretaría del club.</div></div>' +
      '<div class="ows-f full" id="ows-perbox">¿Qué período vas a pagar? <span style="text-transform:none;letter-spacing:0;font-weight:500;color:#a9c6d6;">(el medio mes es solo para aguas abiertas e híbrido)</span><div class="ows-per" id="ows-per">' +
      '<label><input type="radio" name="ows-per" value="mes" checked><span>Mes completo</span></label>' +
      '<label><input type="radio" name="ows-per" value="medio"><span>Medio mes <small>(60 % del mes)</small></span></label></div><div class="ows-nrem" id="ows-nrem">Pagando medio mes no se incluye la remera de regalo.</div></div>' +
      '<label class="ows-f full">Mes que vas a pagar<select id="ows-mes">' + opcionesMes() + '</select></label>' +
      '<div class="ows-f full" id="ows-gbox"><button type="button" class="ows-gtog" id="ows-gtog" aria-expanded="false"><span id="ows-gtx">＋ Pago por otros / familiares</span><small>Si pagás por más de una persona, una sola transferencia por el total.</small></button>' +
      '<div id="ows-gpanel" style="display:none"><p class="ows-gnote">Tu opción de arriba corresponde a la <b>Persona 1</b>. Sumá abajo a cada persona por la que pagás: cada una elige su opción de cuota y completa su ficha. Vas a transferir <b>una sola vez, por el total</b>.</p><div id="ows-gcards"></div><button type="button" class="ows-gadd" id="ows-gadd">＋ Agregar otra persona</button><div class="ows-gres" id="ows-gres"></div></div></div>' +
      '<div class="ows-f full ows-tb" id="ows-tbox" style="display:none"><div class="ows-tbrow">' +
      '<div class="ows-tbtxt"><span class="tk">TRANSFERÍ AL ALIAS <b>' + ALIAS + '</b> LA SUMA DE:</span><span class="tm" id="ows-tmonto">$0</span><span class="ts" id="ows-tsub"></span><button type="button" class="ows-cpy" id="ows-copiar">Copiar alias</button></div>' +
      '<div class="ows-chkcol"><label class="ows-vp">Nombre y apellido de quien transfiere<input type="text" id="ows-pag" autocomplete="off" placeholder="Ej.: Ana Pérez"><small>Tal como figura en Mercado Pago. Si transfiere otra persona, escribí el nombre de esa persona.</small></label>' +
      '<button type="button" class="ows-chk" id="ows-chk" aria-pressed="false"><span class="bx" id="ows-chkbx"></span><span id="ows-chktx">Verificar mi transferencia</span></button><div class="ows-vmsg" id="ows-vmsg" role="status"></div>' +
      '<button type="button" class="ows-chk" id="ows-chk2" aria-pressed="false" style="display:none"><span class="bx" id="ows-chk2bx"></span><span id="ows-chk2tx"></span></button></div>' +
      '</div></div>' +
      '<div class="ows-f full" id="ows-solop" style="display:none;text-transform:none;letter-spacing:0;font-weight:500;font-size:15px;line-height:1.5;color:#eaf3f8;background:rgba(27,204,206,.10);border:1px solid #1BCCCE;border-radius:12px;padding:12px 14px"><span><b>Solo pileta:</b> lo que transferís al alias <b>PROFESDEPILETA</b> es solo una parte de la cuota. La otra parte se paga en la <b>secretaría del Club Sol de Mayo</b>, según tu frecuencia de asistencia. Acá solo te pedimos tu nombre, apellido, WhatsApp y el mes que pagás.</span></span></div>' +
      '<div class="ows-f full" style="text-transform:none;letter-spacing:0;font-weight:700;color:#eaf3f8;font-size:15px;margin-top:6px;"><span id="ows-fh1">Ahora completá tu ficha:</span><span id="ows-fh2" style="display:block;font-weight:500;font-size:13px;line-height:1.45;color:#a9c6d6;margin-top:3px">Estos datos se piden exclusivamente para la cobertura del seguro de Open Water (aguas abiertas e híbrido).</span></div>' +
      '<label class="ows-f">Nombre<input type="text" id="ows-nom" autocomplete="given-name" maxlength="60" placeholder="Tu nombre"></label>' +
      '<label class="ows-f">Apellido<input type="text" id="ows-ape" autocomplete="family-name" maxlength="60" placeholder="Tu apellido"></label>' +
      '<label class="ows-f ows-fi">DNI<input type="text" id="ows-dni" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="Solo números"></label>' +
      '<label class="ows-f ows-fi">CUIL<input type="text" id="ows-cuil" inputmode="numeric" autocomplete="off" maxlength="13" placeholder="11 números (con o sin guiones)"></label>' +
      '<label class="ows-f ows-fi">Fecha de nacimiento<input type="date" id="ows-nac" min="1920-01-01" max="' + hoy() + '"><span class="ows-edad" id="ows-edad"></span></label>' +
      '<label class="ows-f">WhatsApp<input type="tel" id="ows-wa" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="Ej: 2920 123456 (sin 0 ni 15)"></label>' +
      '<label class="ows-f full ows-fi">Email<input type="email" id="ows-mail" autocomplete="email" maxlength="120" placeholder="tucorreo@gmail.com"></label>' +
      '<div class="ows-f full" id="ows-talle-box" style="display:none">Talle de remera <span style="text-transform:none;letter-spacing:0;font-weight:500;color:#a9c6d6;">(obligatorio · regalo en la primera cuota, pagando el mes completo)</span><div class="ows-ch" id="ows-talles">' + talles + '</div></div>' +
      '<div class="ows-f full ows-fi ows-ft"><label class="ows-ter"><input type="checkbox" id="ows-ter"><span>Acepto los términos del programa de socios de Open Water Río Negro.</span></label>' +
      '<details><summary>Ver términos</summary><ul>' +
      '<li>Cuota mensual (socios): solo aguas abiertas ' + plata(PRECIOS.socio.rio) + ' · híbrido (aguas abiertas + pileta) ' + plata(PRECIOS.socio.pileta) + ' al alias + ' + plata(PRECIOS.socio.pileta) + ' de pileta en secretaría.</li>' +
      '<li>Solo aguas abiertas se abona completo al alias. En híbrido se transfieren al alias los primeros ' + plata(PRECIOS.socio.pileta) + ' (aguas abiertas) y los otros ' + plata(PRECIOS.socio.pileta) + ', que corresponden a la pileta, se pagan en la secretaría del Club Sol de Mayo. El híbrido incluye los profesores de pileta si vas a la pileta.</li>' +
      '<li>Podés pagar medio mes solo en aguas abiertas (' + plata(MEDIO.rio) + ') o híbrido (' + plata(MEDIO.pileta) + ' al alias; la parte de pileta la define la secretaría del club). Solo pileta se paga por mes completo.</li>' +
      '<li>Tu inscripción incluye planificación del entrenamiento, seguro del nadador ante accidentes (Mercantil Andina) y seguimiento técnico.</li>' +
      '<li>Los socios reciben la remera oficial en la primera cuota (si pagan el mes completo) y tienen descuentos en las competencias de Open Water.</li>' +
      '<li>Todos los meses vas a recibir un recordatorio por email y por WhatsApp con el link para abonar la cuota.</li>' +
      '<li>Los datos de esta ficha se usan solo para gestionar tu membresía, el seguro y la comunicación con los socios.</li>' +
      '</ul></details></div>' +
      '</div>' +
      '<div id="ows-out"></div>' +
      '<button type="submit" class="ows-btn off" id="ows-go" disabled>INSCRIBIRME</button>' +
      '<div class="ows-falta" id="ows-falta"></div>' +
      '</form>' +
      '<div id="ows-pan" style="display:none"></div>' +
      '</div>';

    var $ = function (s) { return host.querySelector(s); };
    var form = $('#ows-form'), out = $('#ows-out'), go = $('#ows-go'), falta = $('#ows-falta'), pan = $('#ows-pan'), chk = $('#ows-chk');
    var tok = 0, transf = false, transf2 = false, enviando = false, vid = '', verificando = false, grupo = false, vmonto = 0, xn = 0;

    function val(id) { return $(id).value.replace(/\s+/g, ' ').trim(); }
    function radio(n) {
      if (n === 'ows-cond' || n === 'ows-mod') { var q = host.querySelector('input[name=ows-plan]:checked'); if (!q) return ''; var p = q.value.split(':'); return n === 'ows-cond' ? p[0] : p[1]; }
      var r = host.querySelector('input[name=' + n + ']:checked'); return r ? r.value : '';
    }

    function edadDe(iso) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return -1;
      var h = new Date(), e = h.getFullYear() - Number(m[1]);
      if (h.getMonth() + 1 < Number(m[2]) || (h.getMonth() + 1 === Number(m[2]) && h.getDate() < Number(m[3]))) e--;
      return e;
    }
    function baseSel() { var c = radio('ows-cond'), m = radio('ows-mod'); return (c && m && PRECIOS[c] && PRECIOS[c][m]) ? PRECIOS[c][m] : 0; }
    function periodoSel() { if (radio('ows-mod') === 'solopileta') return 'mes'; var r = host.querySelector('input[name=ows-per]:checked'); return r && r.value === 'medio' ? 'medio' : 'mes'; }
    function precioSel() { var b = baseSel(); return (b && periodoSel() === 'medio') ? MEDIO[radio('ows-mod')] : b; }
    var PLANX = {solopileta: 'Solo pileta', rio: 'Solo aguas abiertas', pileta: 'Híbrido (aguas abiertas + pileta)'};
    function xHtml() {
      var tl = TALLES.map(function (t) { return '<option value="' + t + '">' + t + '</option>'; }).join('');
      return '<div class="ows-xp"><div class="ows-xph"><span class="x-tit">PERSONA</span><button type="button" class="ows-xq">Quitar</button></div><div class="ows-xg">' +
        '<label class="ows-f full">Opción de cuota<select class="x-plan"><option value="">Elegí una opción…</option><option value="solopileta">Solo pileta · ' + plata(PRECIOS.socio.solopileta) + '</option><option value="rio">Solo aguas abiertas · ' + plata(PRECIOS.socio.rio) + '</option><option value="pileta">Híbrido · ' + plata(PRECIOS.socio.pileta) + ' al alias (+ ' + plata(PRECIOS.socio.pileta) + ' en secretaría)</option></select></label>' +
        '<label class="ows-f full x-perw" style="display:none">Período<select class="x-per"><option value="mes">Mes completo</option><option value="medio">Medio mes (no incluye remera)</option></select></label>' +
        '<label class="ows-f">Nombre<input type="text" class="x-nom" maxlength="60" autocomplete="off"></label>' +
        '<label class="ows-f">Apellido<input type="text" class="x-ape" maxlength="60" autocomplete="off"></label>' +
        '<label class="ows-f x-fi">DNI<input type="text" class="x-dni" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="Solo números"></label>' +
        '<label class="ows-f x-fi">CUIL<input type="text" class="x-cuil" inputmode="numeric" maxlength="13" autocomplete="off" placeholder="11 números"></label>' +
        '<label class="ows-f x-fi">Fecha de nacimiento<input type="date" class="x-nac" min="1920-01-01" max="' + hoy() + '"></label>' +
        '<label class="ows-f">WhatsApp<input type="tel" class="x-wa" inputmode="tel" maxlength="20" autocomplete="off" placeholder="Ej: 2920 123456"></label>' +
        '<label class="ows-f full x-fi">Email<input type="email" class="x-mail" maxlength="120" autocomplete="off" placeholder="correo@gmail.com"></label>' +
        '<label class="ows-f full x-tw" style="display:none">Talle de remera<select class="x-talle"><option value="">Elegí el talle…</option>' + tl + '</select></label>' +
        '</div><div class="ows-xm x-monto"></div></div>';
    }
    function xs() {
      return [].map.call(host.querySelectorAll('.ows-xp'), function (c) {
        var g = function (k) { var e = c.querySelector(k); return e ? e.value.replace(/\s+/g, ' ').trim() : ''; };
        return {el: c, plan: g('.x-plan'), per: g('.x-per') === 'medio' ? 'medio' : 'mes', nom: g('.x-nom'), ape: g('.x-ape'), dni: g('.x-dni').replace(/\D/g, ''), cuil: g('.x-cuil').replace(/\D/g, ''), nac: g('.x-nac'), wa: g('.x-wa'), mail: g('.x-mail'), talle: g('.x-talle')};
      });
    }
    function precioX(x) { if (!x.plan) return 0; if (x.plan === 'solopileta') return PRECIOS.socio.solopileta; return x.per === 'medio' ? MEDIO[x.plan] : PRECIOS.socio[x.plan]; }
    function totalSel() { var t = precioSel(); if (grupo) xs().forEach(function (x) { t += precioX(x); }); return t; }
    function extrasListos() { return !grupo || (xs().length > 0 && xs().every(function (x) { return !!x.plan; })); }
    function agregarX() {
      if (host.querySelectorAll('.ows-xp').length >= 7) return;
      var d = document.createElement('div'); d.innerHTML = xHtml(); $('#ows-gcards').appendChild(d.firstChild);
    }
    function refrescar() {
      var c = radio('ows-cond'), m = radio('ows-mod'), tb = $('#ows-talle-box');
      var medioSel = periodoSel() === 'medio';
      var solo = (m === 'solopileta');
      var xl = xs(), anyNS = grupo && xl.some(function (x) { return x.plan && x.plan !== 'solopileta'; });
      xl.forEach(function (x, i) {
        var ns = x.plan && x.plan !== 'solopileta';
        x.el.querySelector('.x-tit').textContent = 'PERSONA ' + (i + 2);
        x.el.querySelector('.x-perw').style.display = ns ? '' : 'none';
        [].forEach.call(x.el.querySelectorAll('.x-fi'), function (e) { e.style.display = ns ? '' : 'none'; });
        x.el.querySelector('.x-tw').style.display = (ns && x.per !== 'medio') ? '' : 'none';
        x.el.querySelector('.x-monto').textContent = x.plan ? ('Corresponde ' + plata(precioX(x)) + ' al alias' + (x.plan === 'pileta' ? ' (la parte de pileta se paga en la secretaría del club)' : '') + '.') : '';
      });
      [].forEach.call(host.querySelectorAll('.ows-fi'), function (e) { e.style.display = solo ? 'none' : ''; });
      host.querySelector('.ows-ft').style.display = (!solo || anyNS) ? '' : 'none';
      $('#ows-gpanel').style.display = grupo ? '' : 'none'; $('#ows-gtog').className = 'ows-gtog' + (grupo ? ' on' : ''); $('#ows-gtog').setAttribute('aria-expanded', grupo ? 'true' : 'false');
      $('#ows-gtx').textContent = grupo ? '✕ Quitar «Pago por otros / familiares»' : '＋ Pago por otros / familiares';
      $('#ows-gadd').style.display = xl.length >= 7 ? 'none' : '';
      $('#ows-solop').style.display = solo ? '' : 'none';
      $('#ows-perbox').style.display = solo ? 'none' : '';
      var hib = (m === 'pileta');
      var f1 = solo ? 'Completá tus datos:' : 'Ahora completá tu ficha:'; $('#ows-fh1').textContent = grupo ? 'Persona 1 · ' + f1.charAt(0).toLowerCase() + f1.slice(1) : f1;
      $('#ows-fh2').textContent = solo ? 'Para identificar tu pago de pileta y poder contactarte por WhatsApp.' : 'Estos datos se piden exclusivamente para la cobertura del seguro de Open Water (aguas abiertas e híbrido).';
      if (!enviando) go.textContent = grupo ? 'INSCRIBIR A LAS ' + (1 + xl.length) + ' PERSONAS' : (solo ? 'AVISAR MI PAGO' : 'INSCRIBIRME');
      tb.style.display = (c === 'socio' && !medioSel && !solo) ? '' : 'none';
      $('#ows-nrem').style.display = (c === 'socio' && medioSel && !solo) ? 'block' : 'none';
      var pr = precioSel(), sel = $('#ows-mes');
      [].forEach.call(sel.options, function (o) { var x = listaMeses().filter(function (q) { return q.clave === o.value; })[0]; o.textContent = (x ? x.texto : o.value) + (pr && !grupo ? ' · ' + plata(pr) : ''); });
      var tot = totalSel();
      if (transf && vmonto !== tot) { transf = false; vid = ''; $('#ows-vmsg').className = 'ows-vmsg'; $('#ows-vmsg').textContent = VERIFICAR_PAGO ? 'Cambió el total a transferir: volvé a verificar la transferencia.' : 'Cambió el total a transferir: volvé a tildar la casilla cuando hayas transferido.'; }
      $('#ows-tbox').style.display = (pr && extrasListos()) ? '' : 'none';
      /* la ficha (datos personales) queda bloqueada hasta que la persona confirma la transferencia */
      var bloq = !transf;
      if (bloq) $('#ows-fh1').textContent = '🔒 ' + (VERIFICAR_PAGO ? 'La ficha se activa cuando se verifica tu transferencia.' : 'La ficha se activa cuando tildás la casilla de la transferencia.');
      ['#ows-nom', '#ows-ape', '#ows-dni', '#ows-cuil', '#ows-nac', '#ows-wa', '#ows-mail', '#ows-ter'].forEach(function (q) { var e = $(q); if (!e) return; e.disabled = bloq; var l = e.closest('label'); if (l) l.style.opacity = bloq ? '.45' : ''; });
      [].forEach.call(host.querySelectorAll('.x-nom,.x-ape,.x-dni,.x-cuil,.x-nac,.x-wa,.x-mail,.x-talle'), function (e) { e.disabled = bloq; var l = e.closest('label'); if (l) l.style.opacity = bloq ? '.45' : ''; });
      var tb2 = $('#ows-talle-box'); if (tb2) { tb2.style.opacity = bloq ? '.45' : ''; tb2.style.pointerEvents = bloq ? 'none' : ''; }
      $('#ows-tmonto').textContent = pr ? plata(tot) : '$0';
      var gl = '<div><span>Persona 1' + (val('#ows-nom') ? ' · ' + esc(val('#ows-nom')) : '') + (m ? ' · ' + PLANX[m] + (periodoSel() === 'medio' ? ' (medio mes)' : '') : '') + '</span><span>' + (pr ? plata(pr) : '—') + '</span></div>';
      xl.forEach(function (x, i) { gl += '<div><span>Persona ' + (i + 2) + (x.nom ? ' · ' + esc(x.nom) : '') + (x.plan ? ' · ' + PLANX[x.plan] + (x.per === 'medio' && x.plan !== 'solopileta' ? ' (medio mes)' : '') : ' · elegí su opción') + '</span><span>' + (x.plan ? plata(precioX(x)) : '—') + '</span></div>'; });
      $('#ows-gres').innerHTML = gl + '<div class="tot"><span>TOTAL A TRANSFERIR</span><span>' + plata(tot) + '</span></div>';
      var md = radio('ows-mod'), nsal = '';
      if (md === 'pileta') nsal = medioSel ? 'El medio mes solo reduce el monto que va a PROFESDEPILETA. El resto, correspondiente a la pileta, lo define la secretaría del Club Sol de Mayo.' : 'Los restantes ' + plata(PRECIOS.socio.pileta) + ' corresponden a la pileta y se pagan en la secretaría del Club Sol de Mayo.';
      if (md === 'solopileta') nsal = 'Esto es solo una parte de la cuota: la otra parte se paga en la secretaría del Club Sol de Mayo, según tu frecuencia de asistencia.';
      $('#ows-tsub').textContent = grupo ? 'Es el total de las ' + (1 + xl.length) + ' personas (ver el detalle arriba). En el híbrido, lo de la pileta se paga en la secretaría del Club Sol de Mayo.' : pr ? ((medioSel ? 'Medio mes' + (md === 'pileta' ? ' híbrido (aguas abiertas + pileta)' : ' de aguas abiertas') + ' (el mes completo vale ' + plata(baseSel()) + '). ' : '') + nsal) : '';
      var c2 = $('#ows-chk2'); c2.style.display = (hib && !grupo) ? '' : 'none';
      $('#ows-chktx').innerHTML = !VERIFICAR_PAGO ? (transf ? '<span class="ows-fire" aria-hidden="true">🔥</span>Juro ante el señor que realicé la transferencia a PROFESDEPILETA, o que el infierno me lleve' : '<span class="ows-fire" aria-hidden="true">🔥</span>Juro ante el señor que realicé la transferencia a PROFESDEPILETA, o que el infierno me lleve<small>' + (grupo ? 'por el total de ' + plata(tot) : 'tildá cuando ya hayas transferido') + '</small>') : transf ? 'Pago verificado en Mercado Pago' : (verificando ? 'Verificando…' : (hib && !grupo ? 'Verificar mi pago a OW<small>' + plata(pr || PRECIOS.socio.pileta) + ' al alias ' + ALIAS + '</small>' : 'Verificar mi transferencia<small>' + (grupo ? 'por el total de ' + plata(tot) : 'tocá cuando ya hayas transferido') + '</small>'));
      chk.disabled = verificando; $('#ows-pag').disabled = transf || verificando; $('#ows-pag').parentNode.style.display = VERIFICAR_PAGO ? '' : 'none';
      $('#ows-chk2tx').innerHTML = 'Ya pagué al club SDM<small>' + (medioSel ? 'la parte de pileta, en la secretaría' : plata(PRECIOS.socio.pileta) + ' de pileta, en la secretaría') + ' (opcional: podés hacerlo después)</small>';
      c2.className = 'ows-chk' + (transf2 ? ' on' : ''); c2.setAttribute('aria-pressed', transf2 ? 'true' : 'false'); $('#ows-chk2bx').textContent = transf2 ? '✔' : '';
      chk.className = 'ows-chk' + (transf ? ' on' : ''); chk.setAttribute('aria-pressed', transf ? 'true' : 'false'); $('#ows-chkbx').textContent = transf ? '✔' : '';
      var fl = faltante();
      go.disabled = !!fl || enviando; go.className = 'ows-btn' + (fl ? ' off' : '');
      falta.className = 'ows-falta' + (fl ? '' : ' ok'); var bt = grupo ? 'Inscribir a todas' : (solo ? 'Avisar mi pago' : 'Inscribirme');
      falta.textContent = fl ? '👆 Para activar «' + bt + '»: ' + fl[1] : '✔ Todo listo: apretá «' + bt + '».';
      var e = edadDe($('#ows-nac').value);
      $('#ows-edad').textContent = (e >= 0 && e < 110) ? 'Edad: ' + e + ' años' : '';
    }
    function faltante() {
      if (!radio('ows-cond') || !radio('ows-mod')) return ['#ows-planes', 'elegí tu opción de cuota (tocá una de las tres).'];
      var ex = xs(), solo = radio('ows-mod') === 'solopileta';
      if (grupo && !ex.length) return ['#ows-gadd', 'agregá al menos una persona más (o quitá «Pago por otros / familiares»).'];
      for (var a = 0; a < ex.length; a++) if (!ex[a].plan) return [ex[a].el, 'elegí la opción de cuota de la Persona ' + (a + 2) + '.'];
      if (!transf) return ['#ows-chk', VERIFICAR_PAGO ? 'transferí ' + (grupo ? 'el total indicado' : 'la suma indicada') + ', escribí quién transfiere y tocá «Verificar»: revisamos en Mercado Pago que haya llegado y recién ahí podés enviar la ficha.' : 'transferí ' + (grupo ? 'el total indicado' : 'la suma indicada') + ' al alias y tildá la casilla de la transferencia.'];
      var P1 = grupo ? 'la Persona 1' : 'tu';
      if (val('#ows-nom').length < 2) return ['#ows-nom', 'escribí ' + (grupo ? 'el nombre de la Persona 1.' : 'tu nombre.')];
      if (val('#ows-ape').length < 2) return ['#ows-ape', 'escribí ' + (grupo ? 'el apellido de la Persona 1.' : 'tu apellido.')];
      if (val('#ows-wa').replace(/\D/g, '').length < 8) return ['#ows-wa', 'revisá el WhatsApp' + (grupo ? ' de la Persona 1' : '') + ': con característica, sin 0 ni 15.'];
      if (!solo) {
        if (val('#ows-dni').replace(/\D/g, '').length < 6) return ['#ows-dni', 'revisá el DNI ' + (grupo ? 'de la Persona 1' : '') + ' (solo números).'];
        if (val('#ows-cuil').replace(/\D/g, '').length !== 11) return ['#ows-cuil', 'revisá el CUIL ' + (grupo ? 'de la Persona 1' : '') + ': tiene 11 números.'];
        var n = $('#ows-nac').value;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(n) || n > hoy() || n < '1920-01-01') return ['#ows-nac', 'completá la fecha de nacimiento ' + (grupo ? 'de la Persona 1.' : '.')];
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val('#ows-mail'))) return ['#ows-mail', 'revisá el email ' + (grupo ? 'de la Persona 1.' : '.')];
        if (radio('ows-cond') === 'socio' && periodoSel() !== 'medio' && !radio('ows-talle')) return ['#ows-talles', 'elegí el talle de remera' + (grupo ? ' de la Persona 1.' : '.')];
      }
      for (var k = 0; k < ex.length; k++) {
        var x = ex[k], q = 'la Persona ' + (k + 2) + ': ';
        if (x.nom.length < 2) return [x.el, q + 'falta el nombre.'];
        if (x.ape.length < 2) return [x.el, q + 'falta el apellido.'];
        if (x.wa.replace(/\D/g, '').length < 8) return [x.el, q + 'revisá el WhatsApp (con característica, sin 0 ni 15).'];
        if (x.plan === 'solopileta') continue;
        if (x.dni.length < 6) return [x.el, q + 'revisá el DNI (solo números).'];
        if (x.cuil.length !== 11) return [x.el, q + 'revisá el CUIL: tiene 11 números.'];
        if (!/^\d{4}-\d{2}-\d{2}$/.test(x.nac) || x.nac > hoy() || x.nac < '1920-01-01') return [x.el, q + 'completá la fecha de nacimiento.'];
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.mail)) return [x.el, q + 'revisá el email.'];
        if (x.per !== 'medio' && !x.talle) return [x.el, q + 'elegí el talle de remera.'];
      }
      var pideTer = !solo || ex.some(function (x) { return x.plan !== 'solopileta'; });
      if (pideTer && !$('#ows-ter').checked) return ['#ows-ter', 'aceptá los términos.'];
      return null;
    }
    form.addEventListener('input', refrescar); form.addEventListener('change', function (ev) { if (ev.target && (ev.target.name === 'ows-plan' || ev.target.name === 'ows-per')) { transf = false; transf2 = false; vid = ''; $('#ows-vmsg').textContent = ''; $('#ows-vmsg').className = 'ows-vmsg'; } refrescar(); });
    chk.addEventListener('click', function () {
      if (!VERIFICAR_PAGO) { if (!precioSel() || !extrasListos()) { refrescar(); return; } transf = !transf; vid = ''; vmonto = totalSel(); refrescar(); return; }
      if (transf || verificando) return;
      if (!precioSel() || !extrasListos()) { refrescar(); return; }
      var pg = val('#ows-pag'), vm = $('#ows-vmsg'), mto = totalSel();
      if (pg.split(' ').filter(function (x) { return x.length >= 2; }).length < 2) { vm.className = 'ows-vmsg'; vm.textContent = 'Escribí nombre y apellido de quien hizo la transferencia.'; $('#ows-pag').focus(); return; }
      verificando = true; vm.className = 'ows-vmsg'; vm.textContent = 'Buscando tu transferencia en Mercado Pago…'; refrescar();
      post({accion: 'verificarPago', monto: mto, pagador: pg}).then(function (j) {
        verificando = false;
        if (j && j.ok) { transf = true; vid = j.vid || ''; vmonto = mto; vm.className = 'ows-vmsg ok'; vm.textContent = '✔ Encontramos tu transferencia. Ahora completá tu ficha y enviala.'; }
        else { vm.className = 'ows-vmsg'; vm.textContent = (j && j.error) || 'No pudimos verificar el pago. Probá de nuevo en un momento.'; }
        refrescar();
      }).catch(function () { verificando = false; vm.className = 'ows-vmsg'; vm.textContent = 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'; refrescar(); });
    });
    $('#ows-chk2').addEventListener('click', function () { if (!precioSel()) { refrescar(); return; } transf2 = !transf2; refrescar(); });
    $('#ows-gtog').addEventListener('click', function () {
      grupo = !grupo;
      if (grupo) { if (!host.querySelectorAll('.ows-xp').length) agregarX(); } else { $('#ows-gcards').innerHTML = ''; }
      refrescar();
    });
    $('#ows-gadd').addEventListener('click', function () { agregarX(); refrescar(); });
    $('#ows-gcards').addEventListener('click', function (ev) { var b = ev.target.closest ? ev.target.closest('.ows-xq') : null; if (b) { var c = b.closest('.ows-xp'); c.parentNode.removeChild(c); refrescar(); } });
    $('#ows-copiar').addEventListener('click', function () {
      var b = this, ok = function () { b.textContent = '¡Alias copiado!'; setTimeout(function () { b.textContent = 'Copiar alias'; }, 2200); };
      function sel() { try { var t = document.createElement('textarea'); t.value = ALIAS; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t); ok(); } catch (e) { b.textContent = 'Alias: ' + ALIAS; } }
      try { navigator.clipboard.writeText(ALIAS).then(ok, sel); } catch (e) { sel(); }
    });
    refrescar();

    function post(cuerpo) { return fetch(ENDPOINT, {method: 'POST', body: JSON.stringify(cuerpo)}).then(function (r) { return r.json(); }); }
    function error(msg) { out.innerHTML = '<div class="ows-err">' + esc(msg) + '</div>'; }

    function final(html) { tok++; form.style.display = 'none'; pan.style.display = 'block'; pan.innerHTML = html; }

    function ya(p) {
      final('<div class="ows-ok"><div class="big">¡YA SOS SOCIO OPEN WATER!</div>' +
        '<p>Tu cuota de <b>' + esc(p.mes) + '</b> ya está acreditada' + (p.nSocio ? ' (N° ' + esc(p.nSocio) + ')' : '') + '.</p></div>');
    }

    function volver() {
      tok++; pan.innerHTML = ''; pan.style.display = 'none'; form.style.display = '';
      try { form.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch (e) {}
    }

    function pantallaPileta(p) {
      final('<div class="ows-ok"><div class="big">' + (p.ver ? '¡PAGO VERIFICADO!' : (p.conf ? '¡PAGO REGISTRADO!' : '¡AVISO RECIBIDO!')) + '</div>' +
        '<p>Gracias, <b>' + esc(p.nombre.split(' ')[0]) + '</b>. ' + (p.ver ? 'Verificamos tu transferencia y anotamos' : 'Anotamos') + ' tu pago de pileta de <b>' + esc(p.mes) + (p.periodo === 'medio' ? ' (medio mes)' : '') + '</b>: <b>' + plata(p.monto) + '</b> al alias <b>' + esc(p.alias) + '</b>.</p>' +
        '<p>Recordá que eso es <b>solo una parte</b> de la cuota: la otra parte se paga en la <b>secretaría del Club Sol de Mayo</b>, según tu frecuencia de asistencia.</p></div>' +
        '<button type="button" class="ows-btn sec" id="ows-volver">← VOLVER A LA FICHA</button>');
      pan.querySelector('#ows-volver').addEventListener('click', volver);
    }

    function pantallaGrupo(j) {
      var ps = j.personas || [], malas = ps.filter(function (p) { return !p.ok; }), wa = (j.telefonos && j.telefonos.length ? j.telefonos : ['+54 9 2920 650486', '+54 9 2920 352579']).join(' o ');
      final('<div class="ows-ok"><div class="big">' + (j.verificado ? '¡PAGO VERIFICADO!' : (j.confiado ? '¡LISTO!' : '¡INSCRIPCIÓN ENVIADA!')) + '</div>' +
        '<p>Gracias. Recibimos tu transferencia por <b>' + plata(j.total) + '</b> y quedaron anotadas <b>' + (ps.length - malas.length) + ' de ' + ps.length + '</b> personas:</p>' +
        '<div class="ows-gres" style="text-align:left;margin:0 auto 12px;max-width:520px">' + ps.map(function (p) { return '<div><span>' + (p.ok ? '✔ ' : '⚠ ') + esc(p.nombre) + ' · ' + esc(p.tipo) + (p.mes ? ' · ' + esc(p.mes) : '') + (p.yaPagado ? ' (ya tenía esa cuota paga)' : '') + '</span><span>' + (p.ok ? plata(p.monto) : '—') + '</span></div>'; }).join('') + '</div>' +
        (ps.some(function (p) { return p.remera; }) ? '<p>La primera cuota de cada socio nuevo incluye la <b>remera oficial</b>: te avisamos por WhatsApp cuándo retirarla.</p>' : '') +
        (ps.some(function (p) { return p.tipo === 'Híbrido'; }) ? '<p>En el híbrido, lo correspondiente a la pileta se paga en la secretaría del <b>Club Sol de Mayo</b>.</p>' : '') +
        (malas.length ? '<p style="color:#ffd58a;font-weight:700;">⚠ No se pudo anotar a: ' + malas.map(function (p) { return esc(p.nombre); }).join(', ') + '. Tu transferencia ya quedó registrada: escribinos a openwaterrionegro@gmail.com o por WhatsApp (' + esc(wa) + ').</p>' : (j.verificado ? '<p style="font-size:14.5px;color:#7ee0a4;font-weight:700;">✔ Tu transferencia está verificada en Mercado Pago: las cuotas ya quedaron activas y cada persona recibe su mail de confirmación.</p>' : (j.confiado ? '<p style="font-size:14.5px;color:#7ee0a4;font-weight:700;">✔ Las cuotas ya quedaron registradas como pagas y cada persona recibe su mail de confirmación.</p>' : ''))) +
        '</div><button type="button" class="ows-btn sec" id="ows-volver">← VOLVER A LA FICHA</button>');
      pan.querySelector('#ows-volver').addEventListener('click', volver);
    }

    function pantallaListo(p) {
      var wa = (p.tel && p.tel.length ? p.tel : ['+54 9 2920 650486', '+54 9 2920 352579']).join(' o ');
      final('<div class="ows-ok"><div class="big">' + (p.conf ? '¡LISTO!' : '¡INSCRIPCIÓN ENVIADA!') + '</div>' +
        '<p>Gracias, <b>' + esc(p.nombre.split(' ')[0]) + '</b>. Tu ficha quedó guardada en la planilla de socios.</p>' +
        '<p>Cuota de <b>' + esc(p.mes) + (p.periodo === 'medio' ? ' (medio mes)' : '') + '</b> · ' + esc(p.cond === 'socio' ? 'Socio' : 'No socio') + ' · ' + esc(p.mod === 'rio' ? 'Solo aguas abiertas' : (p.mod === 'solopileta' ? 'Solo pileta' : 'Híbrido (aguas abiertas + pileta)')) + ' · <b>' + plata(p.monto) + '</b> al alias <b>' + esc(p.alias) + '</b>.</p>' +
        (p.mod === 'pileta' ? '<p>' + (p.periodo === 'medio' ? 'El medio mes solo reduce el monto a PROFESDEPILETA: la parte de pileta la define la secretaría del <b>Club Sol de Mayo</b>.' : 'Los restantes ' + plata(PRECIOS.socio.pileta) + ' corresponden a la pileta y se pagan en la secretaría del <b>Club Sol de Mayo</b>.') + (p.pagoClub ? ' Anotamos que ya pagaste en el club.' : ' Cuando pagues en el club, la secretaría te lo confirma.') + '</p>' : (p.mod !== 'rio' ? '<p>El saldo restante de la cuota se arregla con el <b>Club Sol de Mayo</b> en secretaría, según tu frecuencia de asistencia.</p>' : '')) +
        (p.remera ? '<p>Tu primera cuota incluye la <b>remera oficial</b>' + (p.talle ? ' (talle <b>' + esc(p.talle) + '</b>)' : '') + ': te avisamos por WhatsApp cuándo retirarla.</p>' : '') +
        (p.ver ? '<p style="font-size:14.5px;color:#7ee0a4;font-weight:700;">✔ Tu transferencia está verificada en Mercado Pago: tu cuota ya quedó activa y te llega un mail de confirmación.</p></div>' : (p.conf ? '<p style="font-size:14.5px;color:#7ee0a4;font-weight:700;">✔ Tu cuota quedó registrada como paga y tu inscripción está activa. Te llega un mail de confirmación.</p></div>' : '<p style="font-size:14.5px;color:#cfe4ee;">Controlamos tu transferencia y te llega un mail cuando tu cuota queda activa. Para agilizarlo, podés mandarnos el comprobante por WhatsApp (' + esc(wa) + ') con tu nombre y DNI.</p></div>')) +
        '<button type="button" class="ows-btn sec" id="ows-volver">← VOLVER A LA FICHA</button>');
      pan.querySelector('#ows-volver').addEventListener('click', volver);
    }

    function post(cuerpo) { return fetch(ENDPOINT, {method: 'POST', body: JSON.stringify(cuerpo)}).then(function (r) { return r.json(); }); }
    function error(msg) { out.innerHTML = '<div class="ows-err">' + esc(msg) + '</div>'; }

    function enviar() {
      if (enviando) return;
      var f = faltante();
      if (f) { refrescar(); return; }
      out.innerHTML = '';
      if (grupo) {
        var it1 = radio('ows-mod') === 'solopileta' ? {tipo: 'solopileta', nombre: val('#ows-nom'), apellido: val('#ows-ape'), whatsapp: val('#ows-wa')} : {tipo: 'alta', nombre: val('#ows-nom'), apellido: val('#ows-ape'), dni: val('#ows-dni').replace(/\D/g, ''), cuil: val('#ows-cuil').replace(/\D/g, ''), nacimiento: $('#ows-nac').value, whatsapp: val('#ows-wa'), email: val('#ows-mail'), modalidad: radio('ows-mod'), periodo: periodoSel(), talle: periodoSel() === 'medio' ? '' : radio('ows-talle')};
        var its = [it1].concat(xs().map(function (x) { return x.plan === 'solopileta' ? {tipo: 'solopileta', nombre: x.nom, apellido: x.ape, whatsapp: x.wa} : {tipo: 'alta', nombre: x.nom, apellido: x.ape, dni: x.dni, cuil: x.cuil, nacimiento: x.nac, whatsapp: x.wa, email: x.mail, modalidad: x.plan, periodo: x.per, talle: x.per === 'medio' ? '' : x.talle}; }));
        enviando = true; go.disabled = true; go.textContent = 'GUARDANDO…';
        post({accion: 'socioGrupo', ingreso: vid, mes: $('#ows-mes').value, items: its}).then(function (j) {
          enviando = false; refrescar();
          if (!j || !j.ok) return error((j && j.error) || 'No se pudo enviar. Probá de nuevo en un rato o escribinos a openwaterrionegro@gmail.com.');
          pantallaGrupo(j);
          try { host.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch (e) {}
        }).catch(function () { enviando = false; refrescar(); error('No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'); });
        return;
      }
      if (radio('ows-mod') === 'solopileta') {
        var dp = {accion: 'socioPileta', periodo: periodoSel(), transferido: true, ingreso: vid, nombre: val('#ows-nom'), apellido: val('#ows-ape'), whatsapp: val('#ows-wa'), mes: $('#ows-mes').value};
        enviando = true; go.disabled = true; go.textContent = 'GUARDANDO…';
        post(dp).then(function (j) {
          enviando = false; refrescar();
          if (!j || !j.ok) return error((j && j.error) || 'No se pudo enviar el aviso. Probá de nuevo en un rato o escribinos a openwaterrionegro@gmail.com.');
          pantallaPileta({ver: !!j.verificado, conf: !!j.confiado, nombre: dp.nombre + ' ' + dp.apellido, mes: j.mes, periodo: dp.periodo, monto: j.monto || precioSel(), alias: j.alias || ALIAS});
          try { host.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch (e) {}
        }).catch(function () { enviando = false; refrescar(); error('No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'); });
        return;
      }
      var datos = {accion: 'socioAlta', evento: 'socio', medio: 'alias', periodo: periodoSel(), transferido: true, ingreso: vid, pagoClub: (radio('ows-mod') === 'pileta' && transf2), nombre: val('#ows-nom'), apellido: val('#ows-ape'), dni: val('#ows-dni').replace(/\D/g, ''), cuil: val('#ows-cuil').replace(/\D/g, ''), nacimiento: $('#ows-nac').value, whatsapp: val('#ows-wa'), email: val('#ows-mail'), condicion: radio('ows-cond'), modalidad: radio('ows-mod'), mes: $('#ows-mes').value, talle: (radio('ows-cond') === 'socio' && periodoSel() !== 'medio') ? radio('ows-talle') : '', terminos: true};
      enviando = true; go.disabled = true; go.textContent = 'GUARDANDO…';
      post(datos).then(function (j) {
        enviando = false; go.textContent = 'INSCRIBIRME'; refrescar();
        if (!j || !j.ok) return error((j && j.error) || 'No se pudo enviar la ficha. Probá de nuevo en un rato o escribinos a openwaterrionegro@gmail.com.');
        if (j.yaPagado) return ya(j);
        pantallaListo({ver: !!j.verificado, conf: !!j.confiado, periodo: datos.periodo, monto: precioSel(), nombre: datos.nombre + ' ' + datos.apellido, mes: j.mes, remera: !!j.remera, cond: datos.condicion, mod: datos.modalidad, pagoClub: !!datos.pagoClub, talle: datos.talle, alias: j.alias || ALIAS, tel: j.telefonos || []});
        try { host.scrollIntoView({behavior: 'smooth', block: 'start'}); } catch (e) {}
      }).catch(function () {
        enviando = false; go.textContent = 'INSCRIBIRME'; refrescar();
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
