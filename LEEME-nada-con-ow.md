# Nada con OW · pago único ($45.000 a PROFESDEPILETA + $40.000 al Club Sol de Mayo)

Archivos
- ow-sitio-apps-script-COMPLETO.gs  → pegar en Apps Script y «Nueva versión» en la **Aplicación web**.
- ow-socios.js                      → reemplaza el JS del formulario que carga nada-con-ow.html (subirlo a GitHub).

Orden (importante)
1. Apps Script → Configuración del proyecto → Propiedades de la secuencia de comandos → agregar **MP_TOKEN_PROFES**
   con el token (solo lectura) de la cuenta de Mercado Pago donde está el alias PROFESDEPILETA. (No es MP_TOKEN_ALIAS, que es el de OWeclipse.)
2. Pegar el .gs y «Nueva versión». Ajustar SOCIO_DESDE (hora de salida) si publicás más tarde de las 17:30 del 31/12.
3. Ejecutar una vez **diagnosticoProfesdepileta** y mirar el registro: debe mostrar el usuario/mail de la cuenta del alias.
4. Subir ow-socios.js a GitHub.
5. Probar con UNA transferencia real de $45.000 al alias y verificar con el formulario.
