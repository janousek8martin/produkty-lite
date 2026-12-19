cd "$(dirname "$0")"
cat head.html app.js core.js jig.js plan.js vyroba.js pila.js tok.js erp.js auth.js doklady.js cenik.js provoz.js pracovni.js hledani.js nosnost.js odberatele.js app2.js > karty-produktu.html
python3 - <<'P'
s=open('karty-produktu.html').read()
s=s.replace("'palety-","'demo-palety-")
d=open('demo.js').read();i=s.rfind('</script>');s=s[:i]+d+s[i:]
s=s.replace('<title>','<title>DEMO · ',1)
open('demo-system-vyroby.html','w').write(s)
P
